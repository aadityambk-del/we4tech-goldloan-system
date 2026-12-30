import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Shell } from '../Shell';
import { OfficeNav } from '../SiteNav';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table, type TableColumn } from '@astryxdesign/core/Table';
import { Heading, Text } from '@astryxdesign/core/Text';
import { ChartLineDown, Handshake, MapTrifold, Megaphone, PaperPlaneTilt } from '@phosphor-icons/react';
import { LANG_NAME, rupees, tr, useI18n, type Key, type Lang } from '../lib/i18n';
import { check, priceUsed, type Check } from '../lib/loan';
import { uid, update, useSession, useStore, type Complaint, type Notice, type Plan, type SavedLoan } from '../lib/store';
import { StatusTag } from '../StatusTag';
import { Money } from '../market/Bits';
import { Book, type Mark } from '../market/Book';
import { Cover } from '../market/Cover';
import { useActive } from '../lib/flow';
import { useFlip } from '../lib/motion';

type Customer = SavedLoan & { lang: Lang };
type Row<T> = T & Record<string, unknown>;
const when = (at: number, lang: Lang) => new Date(at).toLocaleString(lang + '-IN-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** The loan book, the price slider under it, and what the chosen fall would mean. */
function Picture({ title, note, marks, drop, set, id, children }: { title: string; note?: string; marks: Mark[]; drop: number; set: (n: number) => void; id: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <section className="panel risk">
      <div className="risk-head"><div><h1>{title}</h1>{note && <p className="fine">{note}</p>}</div><label htmlFor={id}>{t('oIf', { n: drop })}</label></div>
      <Book id={id} marks={marks} drop={drop} set={set} height={marks.length < 30 ? 120 : 220} />
      <p className="book-key">{(['safe', 'careful', 'act'] as const).map(k => <span key={k}><i data-s={k} />{t(k)}</span>)}</p>
      <dl className="facts">{children}</dl>
    </section>
  );
}

function Risk() {
  const { t } = useI18n(), s = useStore(), bank = useSession().user?.org ?? '';
  const [drop, setDrop] = useState(0), [show, setShow] = useState('all'), [warn, setWarn] = useState<Customer[] | null>(null);
  const price = priceUsed(s.price);
  const all = useMemo<Customer[]>(() => s.loans.map(l => ({ ...l, lang: l.lang ?? 'en' })), [s.loans]);
  const marks = useMemo(() => all.map(c => ({ id: c.id, cushion: check(c, price).cushion })), [all, price]);
  const rows = all.map(c => ({ ...c, k: check(c, price * (1 - drop / 100)) }) as Row<Customer & { k: Check }>).sort((a, b) => a.k.cushion - b.k.cushion);
  const hit = rows.filter(r => r.k.status === 'act'), told = new Set(s.notices.map(n => n.loanId)), waiting = hit.filter(r => !told.has(r.id));
  /** States only today's figure as fact. A figure from the slider is always sent as an "if". */
  const msg = (c: Customer) => {
    const now = check(c, price), test = check(c, price * (1 - drop / 100));
    if (now.status !== 'act' && test.status === 'act') return tr(c.lang, 'oWarnIf', { name: c.name, n: drop, amt: rupees(test.cash), bank });
    const say = now.status === 'act' ? tr(c.lang, 'actSay', { amt: rupees(now.cash) }) : tr(c.lang, now.status === 'safe' ? 'safeSay' : 'carefulSay');
    return tr(c.lang, 'oWarnMsg', { name: c.name, say, bank });
  };
  const send = () => { if (!warn) return; const add = warn.map<Notice>(c => ({ id: uid(), loanId: c.id, name: c.name, at: Date.now(), lang: c.lang, text: msg(c), seen: false })); update(x => ({ notices: [...x.notices, ...add] })); setWarn(null); };
  const columns: TableColumn<Row<Customer & { k: Check }>>[] = [
    { key: 'name', header: t('oCustomer'), renderCell: r => <VStack gap={0}><span data-flip={r.id} hidden /><Text weight="semibold">{r.name}</Text><Text type="supporting" color="secondary">{LANG_NAME[r.lang]}</Text></VStack> },
    { key: 'karat', header: t('limitUsed'), renderCell: r => <Cover small c={r.k} due={r.due} /> },
    { key: 'due', header: t('oLoan'), align: 'end', renderCell: r => <Text hasTabularNumbers>{rupees(r.due)}</Text> },
    { key: 'status', header: t('oStatus'), renderCell: r => <StatusTag status={r.k.status} /> },
    { key: 'cash', header: t('oNeeds'), align: 'end', renderCell: r => <Text hasTabularNumbers weight={r.k.cash ? 'semibold' : 'normal'}>{r.k.cash ? rupees(r.k.cash) : `${t('oRoom')} ${Math.floor(r.k.cushion * 100)}%`}</Text> },
    { key: 'id', header: t('oNotices'), align: 'end', renderCell: r => told.has(r.id) ? <Text color="secondary">{t('oWarned')}</Text> : <Button label={t('oWarn')} aria-label={`${t('oWarn')} ${r.name}`} onClick={() => setWarn([r])} /> },
  ];
  const shown = show === 'all' ? rows : rows.filter(r => r.k.status === show);
  const one = warn?.[0], flip = useFlip<HTMLDivElement>(shown.map(r => r.id).join()), need = hit.reduce((a, r) => a + r.k.cash, 0);
  if (!all.length) return <VStack gap={6}><Heading level={1}>{t('oRisk')}</Heading><Card><EmptyState title={t('oNoLoans', { bank })} description={t('oNoLoansX')} icon={<ChartLineDown size={40} />} /></Card></VStack>;
  return (
    <VStack gap={6}>
      <Picture id="drop" title={t('oRiskHead', { n: hit.length, m: rows.length })} marks={marks} drop={drop} set={setDrop}>
        <div><dt>{t('oCount')}</dt><dd>{rows.length}</dd></div><div data-status="act"><dt>{t('act')}</dt><dd>{hit.length}</dd></div><div data-status="careful"><dt>{t('careful')}</dt><dd>{rows.filter(r => r.k.status === 'careful').length}</dd></div><div><dt>{t('oNeedTotal')}</dt><dd><Money n={need} /></dd></div>
      </Picture>
      <Card padding={0}>
        <div className="o-bar">
          <div className="o-filter"><SegmentedControl label={t('oStatus')} value={show} onChange={setShow} size="lg">{(['all', 'act', 'careful', 'safe'] as const).map(k => <SegmentedControlItem key={k} value={k} label={t(k === 'all' ? 'oFilterAll' : k)} />)}</SegmentedControl></div>
          <Button size="lg" variant="primary" isDisabled={!waiting.length} label={t('oWarnAll', { n: waiting.length })} icon={<Megaphone size={20} weight="fill" />} onClick={() => setWarn(waiting)} />
        </div>
        <div className="o-table" ref={flip}><Table data={shown} columns={columns} idKey="id" density="balanced" hasHover /></div>
      </Card>
      <Dialog isOpen={!!warn} onOpenChange={o => !o && setWarn(null)} width={560} padding={6}>
        {one && <VStack gap={4}>
          <Heading level={2}>{t('oWarnTitle', { name: warn.length > 1 ? `${one.name} +${warn.length - 1}` : one.name })}</Heading>
          <blockquote className="preview" lang={one.lang}>{msg(one)}</blockquote>
          <HStack gap={3} wrap="wrap"><Button size="lg" variant="primary" label={t('oSend', { lang: [...new Set(warn.map(c => LANG_NAME[c.lang]))].join(', ') })} icon={<PaperPlaneTilt size={20} weight="fill" />} onClick={send} /><Button size="lg" label={t('close')} onClick={() => setWarn(null)} /></HStack>
        </VStack>}
      </Dialog>
    </VStack>
  );
}

function Plans() {
  const { t } = useI18n(), s = useStore();
  return (
    <VStack gap={6}><Heading level={1}>{t('oPlans')}</Heading>
      {s.plans.length ? <Card padding={0}><div className="o-table"><Table data={s.plans as Row<Plan>[]} idKey="id" columns={[
        { key: 'name', header: t('oCustomer'), renderCell: p => <Text weight="semibold">{p.name}</Text> },
        { key: 'monthly', header: t('oPlans'), renderCell: p => t('oPlanLine', { amt: rupees(p.monthly), n: p.months }) },
        { key: 'agreed', header: t('oStatus'), align: 'end', renderCell: p => p.agreed ? <Text>{t('oAgreed')}</Text> : <Button variant="primary" label={t('oAccept')} onClick={() => update(x => ({ plans: x.plans.map(y => (y.id === p.id ? { ...y, agreed: true } : y)) }))} /> },
      ]} /></div></Card> : <Card><EmptyState title={t('oNoPlans')} icon={<Handshake size={40} />} /></Card>}
    </VStack>
  );
}
function Notices() {
  const { t, lang } = useI18n(), s = useStore();
  return (
    <VStack gap={6}><Heading level={1}>{t('oNotices')}</Heading>
      {s.notices.length ? <Card padding={0}><div className="o-table"><Table verticalAlign="top" data={[...s.notices].reverse() as Row<Notice>[]} idKey="id" columns={[
        { key: 'at', header: t('oWhen'), renderCell: n => <Text>{when(n.at, lang)}</Text> },
        { key: 'name', header: t('oCustomer'), renderCell: n => <Text weight="semibold">{n.name}</Text> },
        { key: 'text', header: t('oMessage'), renderCell: n => <span lang={n.lang}>{n.text}</span> },
        { key: 'seen', header: t('oStatus'), renderCell: n => <Text color={n.seen ? 'primary' : 'secondary'}>{t(n.seen ? 'oRead' : 'oUnread')}</Text> },
      ]} /></div></Card> : <Card><EmptyState title={t('oNoNotices')} icon={<PaperPlaneTilt size={40} />} /></Card>}
    </VStack>
  );
}

/** Loans grouped by the district their owners gave. Names never reach this page. */
function Districts() {
  const { t } = useI18n(), s = useStore(), [drop, setDrop] = useState(0), price = priceUsed(s.price);
  const over = (l: SavedLoan) => check(l, price * (1 - drop / 100)).status === 'act';
  const groups = useMemo(() => { const m = new Map<string, { name: string; list: SavedLoan[] }>(); for (const l of s.loans) { const name = l.district!.trim(), k = name.toLowerCase(), g = m.get(k) ?? { name, list: [] }; g.list.push(l); m.set(k, g); } return [...m.values()]; }, [s.loans]);
  const cushion = (l: SavedLoan) => ({ id: l.id, cushion: check(l, price).cushion }), marks = useMemo(() => s.loans.map(cushion), [s.loans, price]);
  const rows = groups.map(g => ({ name: g.name, loans: g.list.length, marks: g.list.map(cushion), share: g.list.filter(over).length / g.list.length })).sort((x, y) => y.share - x.share || y.loans - x.loans), flip = useFlip<HTMLDivElement>(rows.map(r => r.name).join()), past = s.loans.filter(over).length;
  if (!rows.length) return <VStack gap={6}><Heading level={1}>{t('oDistricts')}</Heading><Card><EmptyState title={t('oNoDistricts')} description={t('oNoDistrictsX')} icon={<MapTrifold size={40} />} /></Card></VStack>;
  return (
    <VStack gap={6}>
      <Picture id="drop-all" title={rows[0].share ? t('oGovHead', { name: rows[0].name }) : t('oDistricts')} note={t('oGovText')} marks={marks} drop={drop} set={setDrop}>
        <div><dt>{t('oDistricts')}</dt><dd>{rows.length}</dd></div><div><dt>{t('oCount')}</dt><dd>{marks.length}</dd></div><div data-status="act"><dt>{t('act')}</dt><dd>{past}</dd></div><div><dt>{t('oShare')}</dt><dd>{Math.round((past / marks.length) * 100)}%</dd></div>
      </Picture>
      <Card padding={0}><div className="o-table" ref={flip}><Table data={rows as Row<(typeof rows)[number]>[]} idKey="name" columns={[
        { key: 'name', header: t('oDistrict'), renderCell: d => <Text weight="semibold"><span data-flip={d.name}>{d.name}</span></Text> },
        { key: 'loans', header: t('oCount'), align: 'end', renderCell: d => <Text hasTabularNumbers>{d.loans.toLocaleString('en-IN')}</Text> },
        { key: 'marks', header: t('oRoom'), renderCell: d => <Book small height={52} marks={d.marks} drop={drop} /> },
        { key: 'share', header: t('oShare'), align: 'end', renderCell: d => <Text hasTabularNumbers weight="semibold">{Math.round(d.share * 100)}%</Text> },
      ]} /></div></Card>
    </VStack>
  );
}
function Complaints() {
  const { t, lang } = useI18n(), s = useStore();
  return (
    <VStack gap={6}><Heading level={1}>{t('oComplaints')}</Heading>
      {s.complaints.length ? <Card padding={0}><div className="o-table"><Table data={s.complaints as Row<Complaint>[]} idKey="id" columns={[
        { key: 'name', header: t('oCustomer'), renderCell: c => <VStack gap={0}><Text weight="semibold">{c.name}</Text><Text type="supporting" color="secondary">{c.bank}</Text></VStack> },
        { key: 'rules', header: t('oRule'), renderCell: c => <VStack gap={1}>{c.rules.map(r => <Text key={r}>{t(('c' + r) as Key)}</Text>)}</VStack> },
        { key: 'at', header: t('oWhen'), renderCell: c => <Text>{when(c.at, lang)}</Text> },
        { key: 'asked', header: t('oStatus'), align: 'end', renderCell: c => c.asked ? <Text>{t('oAsked')}</Text> : <Button label={t('oAskBank')} onClick={() => update(x => ({ complaints: x.complaints.map(y => (y.id === c.id ? { ...y, asked: true } : y)) }))} /> },
      ]} /></div></Card> : <Card><EmptyState title={t('oNoComplaints')} /></Card>}
    </VStack>
  );
}

export default function Office() {
  const { t } = useI18n(), s = useStore(), { user } = useSession(), active = useActive(), gov = user?.role === 'gov';
  const open = s.plans.filter(p => !p.agreed).length, asked = s.complaints.filter(c => !c.asked).length;
  // Each kind of staff has only its own pages.
  const items = gov ? [{ tab: 'office/districts', label: 'oDistricts' as const, icon: MapTrifold, Page: Districts }, { tab: 'office/complaints', label: 'oComplaints' as const, icon: Megaphone, count: asked, Page: Complaints }]
    : [{ tab: 'office', label: 'oRisk' as const, icon: ChartLineDown, Page: Risk }, { tab: 'office/plans', label: 'oPlans' as const, icon: Handshake, count: open, Page: Plans }, { tab: 'office/notices', label: 'oNotices' as const, icon: PaperPlaneTilt, Page: Notices }];
  const lost = !items.some(i => i.tab === active), first = items[0].tab;
  useEffect(() => { if (lost) location.replace('#/' + first); }, [lost, first]);
  return (
    <div className="flow"><OfficeNav /><main>
    <Shell single label="office" swap={{ to: '#/app', label: 'borrower' }} tools={<><b className="org">{user?.org}</b><p className="demo">{t('oDemo')}</p></>} groups={[{ title: gov ? 'oGov' : 'oBank', items }]} />
    </main></div>
  );
}
