import { useEffect, useMemo, useState } from 'react';
import { Shell } from '../Shell';
import { OfficeNav } from '../SiteNav';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table, type TableColumn } from '@astryxdesign/core/Table';
import { Heading, Text } from '@astryxdesign/core/Text';
import { ChartLineDown, Handshake, MapTrifold, Megaphone, PaperPlaneTilt } from '@phosphor-icons/react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { LANG_NAME, rupees, tr, useI18n, type Key, type Lang } from '../lib/i18n';
import { check, priceUsed, type Check } from '../lib/loan';
import { uid, update, useSession, useStore, type Complaint, type Notice, type Plan, type SavedLoan } from '../lib/store';
import { StatusTag } from '../StatusTag';
import { Money, UseBar } from '../market/Bits';
import { useActive } from '../lib/flow';
import { calm, useFlip } from '../lib/motion';

type Customer = SavedLoan & { lang: Lang };
type Row<T> = T & Record<string, unknown>;
const when = (at: number, lang: Lang) => new Date(at).toLocaleString(lang + '-IN-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function DropControl({ id, drop, set }: { id: string; drop: number; set: (n: number) => void }) {
  const { t } = useI18n();
  return <div className="drop"><label htmlFor={id}>{t('oIf', { n: drop })}</label><input id={id} className="range" type="range" min={0} max={30} value={drop} onChange={e => set(+e.target.value)} style={{ '--at': drop / 30 } as object} /></div>;
}
function Curve({ share, drop }: { share: (d: number) => number; drop: number }) {
  const { t } = useI18n();
  const data = useMemo(() => Array.from({ length: 31 }, (_, d) => ({ d, s: Math.round(share(d) * 1000) / 10 })), [share]);
  return (
    <Card padding={5}><VStack gap={3}><Heading level={2}>{t('oCurve')}</Heading>
      <div className="curve" role="img" aria-label={`${t('oIf', { n: drop })}: ${Math.round(share(drop) * 100)}%`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="d" type="number" domain={[0, 30]} ticks={[0, 10, 20, 30]} tickFormatter={v => v + '%'} stroke="var(--ink-soft)" tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={v => v + '%'} stroke="var(--ink-soft)" tickLine={false} axisLine={false} />
            <Tooltip formatter={v => [v + '%', t('oShare')]} labelFormatter={v => t('oIf', { n: String(v) })} contentStyle={{ background: 'var(--sheet)', borderColor: 'var(--line)', borderRadius: 8 }} />
            <Area dataKey="s" type="monotone" stroke="var(--gold)" strokeWidth={2.4} fill="var(--gold)" fillOpacity={0.14} isAnimationActive={!calm()} animationDuration={700} />
            <ReferenceLine x={drop} stroke="var(--act)" strokeWidth={1.6} strokeDasharray="6 5" />
          </AreaChart>
        </ResponsiveContainer>
      </div></VStack></Card>
  );
}

function Risk() {
  const { t } = useI18n(), s = useStore(), bank = useSession().user?.org ?? '';
  const [drop, setDrop] = useState(0), [show, setShow] = useState('all'), [warn, setWarn] = useState<Customer[] | null>(null);
  const price = priceUsed(s.price);
  const all = useMemo<Customer[]>(() => s.loans.map(l => ({ ...l, lang: l.lang ?? 'en' })), [s.loans]);
  const share = useMemo(() => (d: number) => all.filter(c => check(c, price * (1 - d / 100)).status === 'act').length / (all.length || 1), [all, price]);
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
    { key: 'karat', header: t('limitUsed'), renderCell: r => <UseBar small c={r.k} due={r.due} /> },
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
      <div className="o-head"><VStack gap={2}><Heading level={1}>{t('oRiskHead', { n: hit.length, m: rows.length })}</Heading></VStack><DropControl id="drop" drop={drop} set={setDrop} /></div>
      <dl className="kpis"><div><dt>{t('oCount')}</dt><dd>{rows.length}</dd></div><div data-status="act"><dt>{t('act')}</dt><dd>{hit.length}</dd></div><div data-status="careful"><dt>{t('careful')}</dt><dd>{rows.filter(r => r.k.status === 'careful').length}</dd></div><div><dt>{t('oNeedTotal')}</dt><dd><Money n={need} /></dd></div></dl>
      <Curve share={share} drop={drop} />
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
  const past = (l: SavedLoan, d: number) => check(l, price * (1 - d / 100)).status === 'act';
  const groups = useMemo(() => { const m = new Map<string, { name: string; list: SavedLoan[] }>(); for (const l of s.loans) { const name = l.district!.trim(), k = name.toLowerCase(), g = m.get(k) ?? { name, list: [] }; g.list.push(l); m.set(k, g); } return [...m.values()]; }, [s.loans]);
  const share = useMemo(() => (d: number) => s.loans.filter(l => past(l, d)).length / (s.loans.length || 1), [s.loans, price]);
  const rows = groups.map(g => ({ name: g.name, loans: g.list.length, share: g.list.filter(l => past(l, drop)).length / g.list.length })).sort((x, y) => y.share - x.share || y.loans - x.loans), flip = useFlip<HTMLDivElement>(rows.map(r => r.name).join());
  if (!rows.length) return <VStack gap={6}><Heading level={1}>{t('oDistricts')}</Heading><Card><EmptyState title={t('oNoDistricts')} description={t('oNoDistrictsX')} icon={<MapTrifold size={40} />} /></Card></VStack>;
  return (
    <VStack gap={6}>
      <div className="o-head"><VStack gap={2}><Heading level={1}>{rows[0].share ? t('oGovHead', { name: rows[0].name }) : t('oDistricts')}</Heading><Text type="large" color="secondary">{t('oGovText')}</Text></VStack><DropControl id="drop-all" drop={drop} set={setDrop} /></div>
      <Curve share={share} drop={drop} />
      <Card padding={0}><div className="o-table" ref={flip}><Table data={rows as Row<(typeof rows)[number]>[]} idKey="name" columns={[
        { key: 'name', header: t('oDistrict'), renderCell: d => <Text weight="semibold"><span data-flip={d.name}>{d.name}</span></Text> },
        { key: 'loans', header: t('oCount'), align: 'end', renderCell: d => <Text hasTabularNumbers>{d.loans.toLocaleString('en-IN')}</Text> },
        { key: 'share', header: t('oShare'), renderCell: d => <ProgressBar label={d.name} isLabelHidden hasValueLabel value={Math.round(d.share * 100)} variant={d.share > 0.4 ? 'error' : d.share > 0.2 ? 'warning' : 'success'} /> },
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
