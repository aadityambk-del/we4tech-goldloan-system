import { useEffect, useMemo, useRef, useState } from 'react';
import { AreaSeries, CandlestickSeries, ColorType, createChart, CrosshairMode, LineStyle, type IChartApi, type IPriceLine, type ISeriesApi } from 'lightweight-charts';
import { ChartLine, ChartBar, Pause, Play } from '@phosphor-icons/react';
import { fmtDate, rupees, useI18n } from '../lib/i18n';
import { change, RANGES, type Candle, type Range } from '../lib/market';
import { calm } from '../lib/motion';
import { Change } from './Bits';
import { Roll } from './Roll';
import { SourceTag } from './Source';

type S = ISeriesApi<'Area'> | ISeriesApi<'Candlestick'>;
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

/** Price chart with this loan's trouble line on it. `test` marks a "what if" price; `onDay` reports each day during a replay. */
export function MarketChart({ days: data, now, warnAt, test, height = 360, onDay }: { days: Candle[]; now: Candle | null; warnAt: number; test?: number; height?: number; onDay?: (price: number | null) => void }) {
  const { t, lang, mode } = useI18n(), box = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<Range>('1Y'), [kind, setKind] = useState<'line' | 'candles'>('line'), [hover, setHover] = useState<Candle | null>(null), [playing, setPlaying] = useState(false), [live, setLive] = useState<Candle | null>(null);
  const ref = useRef<{ chart: IChartApi; series: S; warn: IPriceLine; test?: IPriceLine } | null>(null), stop = useRef(() => {}), busy = useRef(false), late = useRef(false), first = useRef(true);
  const lines = useRef({ warnAt, test }); lines.current = { warnAt, test };
  const report = useRef(onDay); report.current = onDay;
  const rows = useMemo(() => (now ? [...data, now] : data).slice(-RANGES[range]), [data, now, range]), latest = useRef(rows); latest.current = rows;
  const span = useRef([0, 0]); span.current = [Math.min(...rows.map(c => c.low)), Math.max(...rows.map(c => c.high))];
  const point = (c: Candle) => (kind === 'line' ? { time: c.time, value: c.close } : { ...c });

  /** Draws the days in one by one, over `ms`. Days still to come hold their place on the axis. */
  const run = (ms: number, tell: boolean) => {
    const r = ref.current, rows = latest.current; if (!r) return;
    stop.current(); const t0 = performance.now(); let shown = 0, id = 0;
    const draw = (n: number) => { shown = n; r.series.setData(rows.map((c, i) => (i < n ? point(c) : { time: c.time })) as never); r.chart.timeScale().setVisibleLogicalRange({ from: -0.5, to: rows.length - 0.5 }); if (tell) { setLive(rows[n - 1]); report.current?.(rows[n - 1].close); } };
    r.chart.timeScale().applyOptions({ fixLeftEdge: false, fixRightEdge: false });
    busy.current = true; draw(1);
    if (tell) setPlaying(true);
    const end = () => { cancelAnimationFrame(id); busy.current = false; if (late.current) { late.current = false; r.series.setData(latest.current.map(point) as never); } r.chart.timeScale().applyOptions({ fixLeftEdge: true, fixRightEdge: true }); r.chart.timeScale().fitContent(); if (tell) { setPlaying(false); setLive(null); report.current?.(null); } stop.current = () => {}; };
    stop.current = () => { r.series.setData(rows.map(point) as never); end(); };
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / ms)), want = Math.max(1, Math.round((tell ? p : 1 - (1 - p) ** 3) * rows.length));
      if (want > shown) draw(want);
      if (p < 1) id = requestAnimationFrame(tick); else end();
    };
    id = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const el = box.current!, gold = css('--gold'), up = css('--up'), down = css('--down'), line = css('--line');
    const chart = createChart(el, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: css('--ink-soft'), fontFamily: css('--font'), fontSize: 12, attributionLogo: true },
      grid: { vertLines: { visible: false }, horzLines: { color: line } },
      rightPriceScale: { borderVisible: false, entireTextOnly: true, scaleMargins: { top: 0.08, bottom: 0.08 } }, timeScale: { borderColor: line, fixLeftEdge: true, fixRightEdge: true },
      crosshair: { mode: CrosshairMode.Magnet, vertLine: { color: css('--line-strong'), labelBackgroundColor: css('--tag') }, horzLine: { color: css('--line-strong'), labelBackgroundColor: css('--tag') } },
      localization: { locale: lang + '-IN-u-nu-latn', priceFormatter: (p: number) => rupees(p) },
      handleScroll: { vertTouchDrag: false }, handleScale: { mouseWheel: false },
    });
    // The trouble line must always be in view, even far below today's price.
    const fit = (base: () => { priceRange: { minValue: number; maxValue: number } | null } | null) => {
      const b = base(); if (!b?.priceRange) return b;
      const all = [lines.current.warnAt, lines.current.test ?? lines.current.warnAt].filter(v => v > b.priceRange!.minValue * 0.55 && v < b.priceRange!.maxValue * 1.3);
      return { ...b, priceRange: { minValue: Math.min(span.current[0], ...all), maxValue: Math.max(span.current[1], ...all) } };
    };
    const common = { priceLineVisible: false, autoscaleInfoProvider: fit as never };
    const series: S = kind === 'line'
      ? chart.addSeries(AreaSeries, { ...common, lineColor: gold, lineWidth: 2, topColor: css('--gold-fade'), bottomColor: 'transparent' })
      : chart.addSeries(CandlestickSeries, { ...common, upColor: up, borderUpColor: up, wickUpColor: up, downColor: down, borderDownColor: down, wickDownColor: down });
    const warn = series.createPriceLine({ price: lines.current.warnAt, color: down, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: t('limitLine') });
    ref.current = { chart, series, warn };
    chart.subscribeCrosshairMove(p => setHover(p.time ? latest.current.find(c => c.time === p.time) ?? null : null));
    return () => { stop.current(); ref.current = null; chart.remove(); };
  }, [data, kind, mode, lang]);

  useEffect(() => {
    const r = ref.current; if (!r) return;
    stop.current();
    if (first.current && !calm() && !document.hidden) run(1100, false);
    else { r.series.setData(latest.current.map(point) as never); r.chart.timeScale().fitContent(); }
    first.current = false;
  }, [data, range, kind, mode, lang]);

  // A new live price moves only the last point. The drawing in and the replay are left alone.
  useEffect(() => {
    const r = ref.current; if (!r) return;
    if (busy.current) { late.current = true; return; }
    r.series.setData(latest.current.map(point) as never);
  }, [now]);

  useEffect(() => {
    const r = ref.current; if (!r) return;
    r.warn.applyOptions({ price: warnAt });
    if (test === undefined) { if (r.test) { r.series.removePriceLine(r.test); r.test = undefined; } }
    else if (r.test) r.test.applyOptions({ price: test });
    else r.test = r.series.createPriceLine({ price: test, color: css('--ink'), lineWidth: 1, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: t('whatIf') });
    r.series.applyOptions({}); // re-fit the scale
  }, [warnAt, test, kind, mode, lang, data]);

  const last = rows[rows.length - 1], over = live ?? hover, shown = over ?? last, ch = change(rows, rows.length - 1);
  return (
    <div className="mc">
      <div className="mc-head">
        <div><span className="mc-name">{t('gold24')} <SourceTag /></span><strong className="mc-price" data-live={!!live}><Roll n={test ?? shown.close} /></strong>
          <span className="mc-sub">{over ? <>{fmtDate(over.time, lang)} <Change abs={over.close - over.open} pct={(over.close / over.open - 1) * 100} /></> : <><Change {...ch} /> {range}</>}</span></div>
        <div className="mc-tools">
          <div className="seg" role="group">{(Object.keys(RANGES) as Range[]).map(r => <button key={r} aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>)}</div>
          <div className="seg" role="group"><button aria-pressed={kind === 'line'} onClick={() => setKind('line')} aria-label={t('lineChart')} title={t('lineChart')}><ChartLine size={18} /></button><button aria-pressed={kind === 'candles'} onClick={() => setKind('candles')} aria-label={t('candles')} title={t('candles')}><ChartBar size={18} /></button></div>
          {onDay && <button className="replay" onClick={() => (playing ? stop.current() : range === '1Y' ? run(9000, true) : (setRange('1Y'), setTimeout(() => run(9000, true), 60)))}>{playing ? <Pause weight="fill" /> : <Play weight="fill" />}{t(playing ? 'stop' : 'replay')}</button>}
        </div>
      </div>
      <div ref={box} className="mc-plot" style={{ minHeight: height }} role="img" aria-label={`${t('gold24')}. ${rupees(last.close)}. ${t('warnAt', { amt: rupees(warnAt) })}`} />
    </div>
  );
}
