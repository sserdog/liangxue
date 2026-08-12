"use client";

import { useEffect, useMemo, useState } from "react";

type Type = "判断题" | "单选题" | "多选题";
type Question = { id: string; subject: string; type: Type; question: string; options: { key: string; text: string }[]; answer: string; explanation: string };
type Record = { selected: string[]; correct: boolean; time: string; nextReview?: string; reviewStep?: number };
type Store = { records: Record<string, Record>; cursor: Record<string, number> };
const subjects = ["教育学", "心理学"];
const typeOrder: Type[] = ["单选题", "多选题", "判断题"];
const schedule = [1, 2, 4, 7, 15, 30];

const emptyStore: Store = { records: {}, cursor: {} };
const today = () => new Date().toISOString();
const keyOf = (s: string, t: Type) => `${s}-${t}`;
const answerKeys = (q: Question) => (q.type === "判断题" ? [q.answer.trim()] : (q.answer.match(/[A-D]/g) || []).sort());
const same = (a: string[], b: string[]) => [...a].sort().join("") === [...b].sort().join("");
const due = (r?: Record) => Boolean(r?.nextReview && new Date(r.nextReview) <= new Date());
const fmt = (date: string) => new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(date));

export default function Home() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [store, setStore] = useState<Store>(emptyStore);
  const [view, setView] = useState<"home" | "practice" | "wrong" | "report">("home");
  const [subject, setSubject] = useState("教育学");
  const [type, setType] = useState<Type>("单选题");
  const [queue, setQueue] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    fetch("/questions.json").then(r => r.json()).then(setQuestions);
    try { setStore(JSON.parse(localStorage.getItem("liangxuetong-progress") || "null") || emptyStore); } catch { /* first use */ }
  }, []);
  useEffect(() => { localStorage.setItem("liangxuetong-progress", JSON.stringify(store)); }, [store]);

  const stats = useMemo(() => {
    const records = Object.values(store.records);
    const correct = records.filter(r => r.correct).length;
    const wrong = records.filter(r => !r.correct).length;
    return { done: records.length, correct, wrong, rate: records.length ? Math.round(correct / records.length * 100) : 0, due: records.filter(due).length };
  }, [store]);
  const subjectCounts = (s: string) => ({ total: questions.filter(q => q.subject === s).length, done: questions.filter(q => q.subject === s && store.records[q.id]).length });
  const current = queue[index];

  function startPractice(s = subject, t = type) {
    const list = questions.filter(q => q.subject === s && q.type === t);
    const cursor = store.cursor[keyOf(s, t)] || 0;
    setSubject(s); setType(t); setQueue(list); setIndex(Math.min(cursor, Math.max(0, list.length - 1))); setPicked([]); setChecked(false); setView("practice");
  }
  function startWrong() {
    const list = questions.filter(q => !store.records[q.id]?.correct && (due(store.records[q.id]) || !store.records[q.id]?.nextReview));
    setQueue(list); setIndex(0); setPicked([]); setChecked(false); setView("wrong");
  }
  function toggle(choice: string) {
    if (checked || !current) return;
    if (current.type === "多选题") setPicked(p => p.includes(choice) ? p.filter(x => x !== choice) : [...p, choice]);
    else setPicked([choice]);
  }
  function submit() {
    if (!current || !picked.length) return;
    const correct = same(picked, answerKeys(current));
    const old = store.records[current.id];
    const step = correct ? Math.min((old?.reviewStep ?? -1) + 1, schedule.length - 1) : 0;
    const next = new Date(); next.setDate(next.getDate() + schedule[step]);
    setStore(prev => ({ records: { ...prev.records, [current.id]: { selected: picked, correct, time: today(), reviewStep: step, nextReview: correct ? undefined : next.toISOString() } }, cursor: view === "practice" ? { ...prev.cursor, [keyOf(subject, type)]: index + 1 } : prev.cursor }));
    setChecked(true);
  }
  function next() { if (index < queue.length - 1) { setIndex(index + 1); setPicked([]); setChecked(false); } else setView("home"); }

  return <main>
    <header className="topbar"><button className="brand" onClick={() => setView("home")}><i>学</i> 两学通</button><nav>{[["home","⌂ 首页"],["practice","▣ 刷题"],["wrong","! 错题本"],["report","▥ 学习报告"]].map(([id, label]) => <button key={id} className={view === id ? "active" : ""} onClick={() => id === "practice" ? startPractice() : id === "wrong" ? startWrong() : setView(id as typeof view)}>{label}</button>)}</nav></header>
    <div className="shell">
      {view === "home" && <HomeScreen stats={stats} counts={subjectCounts} onStart={startPractice} onWrong={startWrong} onReport={() => setView("report")} />}
      {view === "practice" && current && <Practice current={current} index={index} total={queue.length} picked={picked} checked={checked} onPick={toggle} onSubmit={submit} onNext={next} />}
      {view === "practice" && !current && <Empty title="题库加载中" detail="正在准备学习内容…" onBack={() => setView("home")} />}
      {view === "wrong" && (current ? <Practice current={current} index={index} total={queue.length} picked={picked} checked={checked} onPick={toggle} onSubmit={submit} onNext={next} wrong /> : <Empty title="当前没有待复习错题" detail="答错后会按 1、2、4、7、15、30 天的节奏提醒复习。" onBack={() => setView("home")} />)}
      {view === "report" && <Report questions={questions} store={store} stats={stats} />}
    </div>
  </main>;
}

function HomeScreen({ stats, counts, onStart, onWrong, onReport }: { stats: { done:number; correct:number; wrong:number; rate:number; due:number }; counts:(s:string)=>{total:number;done:number}; onStart:(s?:string,t?:Type)=>void; onWrong:()=>void; onReport:()=>void }) { return <>
  <section className="hero"><span>♧ 两学通</span><h1>高等教育学 · 高等教育心理学<br />备考刷题利器</h1><p>980 道真题精练，逐题深度解析，错题智能复习，学习数据可视化分析</p><div><button className="primary" onClick={() => onStart()}>▣ 开始刷题</button><button className="ghost" onClick={onReport}>▥ 学习报告</button></div></section>
  <section className="stats">{[["▣",stats.done,"已答题数"],["✓",`${stats.rate}%`,"正确率"],["!",stats.wrong,"错题本"],["↗",stats.due,"待复习"]].map(([i,n,l]) => <article key={String(l)}><span>{i}</span><strong>{n}</strong><small>{l}</small></article>)}</section>
  <section className="subjects">{subjects.map((s, i) => { const c=counts(s); return <article className={`subject s${i}`} key={s}><div className="subject-icon">{i ? "♧" : "▰"}</div><h2>{s}</h2><p>{i ? "学习理论、心理发展、心理健康" : "教育学原理、课程理论、高等教育史"}</p><div className="tags">共 <b>{c.total}</b> 题　已完成 <b>{c.done}</b> 题</div><div className="type-buttons">{typeOrder.map(t => <button key={t} onClick={() => onStart(s,t)}>{t}</button>)}</div><button className="start" onClick={() => onStart(s,"单选题")}>开始练习 →</button></article>})}</section>
  <section className="shortcuts"><button onClick={onWrong}><b>!　错题本</b><span>复习做错的题目　→</span></button><button onClick={onReport}><b>▥　学习报告</b><span>查看数据统计与分析　→</span></button><button onClick={() => onStart()}><b>▣　继续刷题</b><span>从上次进度继续　→</span></button></section>
</> }

function Practice({ current, index, total, picked, checked, onPick, onSubmit, onNext, wrong }: { current:Question; index:number; total:number; picked:string[]; checked:boolean; onPick:(x:string)=>void; onSubmit:()=>void; onNext:()=>void; wrong?:boolean }) { const correct = same(picked, answerKeys(current)); const choices = current.type === "判断题" ? [{key:"正确",text:"正确"},{key:"错误",text:"错误"}] : current.options; return <section className="practice"><div className="crumb"><button>‹ 返回</button><span>{wrong ? "错题复习" : `${current.subject} · ${current.type}`}</span><b>{index + 1} / {total}</b></div><div className="progress"><i style={{ width: `${(index + 1) / total * 100}%` }} /></div><article className="question-card"><label>{current.type}{current.type === "多选题" && "（可多选）"}</label><h1>{index + 1}. {current.question}</h1><div className="options">{choices.map(o => <button key={o.key} className={`${picked.includes(o.key) ? "picked" : ""} ${checked && answerKeys(current).includes(o.key) ? "answer" : ""} ${checked && picked.includes(o.key) && !answerKeys(current).includes(o.key) ? "wrongpick" : ""}`} onClick={() => onPick(o.key)}><i>{o.key}</i>{o.text}</button>)}</div>{checked && <div className={`result ${correct ? "good" : "bad"}`}><h3>{correct ? "回答正确，继续保持！" : `正确答案：${current.answer}`}</h3><p>{current.explanation}</p></div>}<footer>{!checked ? <button className="primary submit" disabled={!picked.length} onClick={onSubmit}>提交答案</button> : <button className="primary submit" onClick={onNext}>{index < total-1 ? "下一题 →" : "完成练习"}</button>}</footer></article></section> }
function Empty({ title, detail, onBack }:{title:string;detail:string;onBack:()=>void}) { return <section className="empty"><span>✓</span><h1>{title}</h1><p>{detail}</p><button className="primary" onClick={onBack}>返回首页</button></section> }
function Report({ questions, store, stats }:{questions:Question[];store:Store;stats:{done:number;correct:number;wrong:number;rate:number;due:number}}) { const bySubject=subjects.map(s=>{const qs=questions.filter(q=>q.subject===s);const rs=qs.map(q=>store.records[q.id]).filter(Boolean); return {s,total:qs.length,done:rs.length,correct:rs.filter(x=>x.correct).length}}); return <section className="report"><div className="report-head"><span>▥ 学习报告</span><h1>你的学习进展</h1><p>每一次坚持，都在让你更接近目标。</p></div><div className="report-grid"><article><small>累计答题</small><b>{stats.done}</b><em>/ {questions.length} 题</em></article><article><small>正确率</small><b>{stats.rate}%</b><em>已答对 {stats.correct} 题</em></article><article><small>错题待复习</small><b>{stats.due}</b><em>按遗忘曲线提醒</em></article></div><article className="breakdown"><h2>科目完成度</h2>{bySubject.map(x=><div key={x.s}><header><b>{x.s}</b><span>{x.done} / {x.total} 题 · 正确率 {x.done ? Math.round(x.correct/x.done*100) : 0}%</span></header><div className="bar"><i style={{width:`${x.done/x.total*100}%`}} /></div></div>)}<p className="note">错题复习采用艾宾浩斯节奏：首次答错后安排第 1、2、4、7、15、30 天复习；每次答对将继续推进下一阶段。</p></article></section> }
