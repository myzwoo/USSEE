import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Calendar, DollarSign, BookOpen, Dumbbell, MessageCircle,
  Plus, X, ChevronLeft, ChevronRight, Trash2, Edit3, Check,
  Sun, Moon, Clock, MapPin, Tag, TrendingUp, TrendingDown,
  PieChart, Target, Utensils, Camera, Heart, Star, Send,
  Settings, AlertCircle, CheckCircle, Sparkles,
  Mic, MicOff, Bell, BellOff, Leaf, Volume2
} from "lucide-react";
import { PieChart as RePieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

// ─── Constants ───
const EWHA_GREEN = "#00462A";
const EWHA_LIGHT = "#E6F0EB";
const EWHA_MID = "#3D7A5F";
const COLORS = {
  약속: "#6366F1", 알바: "#F59E0B", 수업: "#EC4899",
  공부: "#8B5CF6", 운동: "#10B981", 식비: "#F97316",
  교통: "#3B82F6", 쇼핑: "#E11D48", 기타: "#6B7280",
  수입: "#10B981", 지출: "#EF4444"
};
const DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const MEAL_TYPES = ["아침", "점심", "저녁", "간식"];
const BUDGET_CATS = ["식비", "교통", "쇼핑", "카페", "문화", "교육", "통신", "기타"];

// ─── Helpers ───
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fmt = (d) => d.toISOString().slice(0, 10);
const fmtMonth = (d) => `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
const fmtDay = (d) => `${d.getMonth() + 1}/${d.getDate()}(${DAYS[(d.getDay() + 6) % 7]})`;
const comma = (n) => n.toLocaleString();

// ─── Storage Hook ───
function useStore(key, init) {
  const [data, setData] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : init;
    } catch { return init; }
  });
  const [loaded, setLoaded] = useState(true);

  const save = useCallback((val) => {
    const next = typeof val === "function" ? val(data) : val;
    setData(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    return next;
  }, [key, data]);

  return [data, save, loaded];
}

// ─── Modal ───
function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative bg-white w-full max-w-md max-h-[85vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold" style={{ color: EWHA_GREEN }}>{title}</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Input Components ───
function Input({ label, ...props }) {
  return (
    <div className="mb-3">
      {label && <label className="block text-sm font-medium text-gray-600 mb-1">{label}</label>}
      <input className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-800 transition" {...props} />
    </div>
  );
}
function Select({ label, options, ...props }) {
  return (
    <div className="mb-3">
      {label && <label className="block text-sm font-medium text-gray-600 mb-1">{label}</label>}
      <select className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-800 bg-white" {...props}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
function Btn({ children, variant = "primary", className = "", ...props }) {
  const base = "px-4 py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-1.5";
  const v = variant === "primary"
    ? "text-white hover:opacity-90" : "border border-gray-200 text-gray-600 hover:bg-gray-50";
  return <button className={`${base} ${v} ${className}`} style={variant === "primary" ? { background: EWHA_GREEN } : {}} {...props}>{children}</button>;
}

// ─── Badge ───
function Badge({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: color + "20", color }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TAB 1: CALENDAR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function CalendarTab({ events, saveEvents, categories }) {
  const [current, setCurrent] = useState(new Date());
  const [selected, setSelected] = useState(fmt(new Date()));
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", date: fmt(new Date()), startTime: "12:00", endTime: "13:00", category: "약속", memo: "", location: "" });

  const year = current.getFullYear(), month = current.getMonth();
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const dayEvents = useMemo(() => events.filter(e => e.date === selected), [events, selected]);

  const openNew = () => { setEditing(null); setForm({ title: "", date: selected, startTime: "12:00", endTime: "13:00", category: "약속", memo: "", location: "" }); setModal(true); };
  const openEdit = (ev) => { setEditing(ev.id); setForm({ ...ev }); setModal(true); };
  const handleSave = () => {
    if (!form.title.trim()) return;
    if (editing) saveEvents(prev => prev.map(e => e.id === editing ? { ...form, id: editing } : e));
    else saveEvents(prev => [...prev, { ...form, id: uid() }]);
    setModal(false);
  };
  const handleDelete = (id) => saveEvents(prev => prev.filter(e => e.id !== id));

  const prevMonth = () => setCurrent(new Date(year, month - 1));
  const nextMonth = () => setCurrent(new Date(year, month + 1));

  const hasEvent = (day) => events.some(e => e.date === `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  const getDateStr = (day) => `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  return (
    <div>
      {/* Month Nav */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={prevMonth} className="p-2 rounded-full hover:bg-gray-100"><ChevronLeft size={20} /></button>
        <h2 className="text-lg font-bold">{fmtMonth(current)}</h2>
        <button onClick={nextMonth} className="p-2 rounded-full hover:bg-gray-100"><ChevronRight size={20} /></button>
      </div>

      {/* Day Headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DAYS.map(d => <div key={d} className="text-center text-xs font-medium text-gray-400 py-1">{d}</div>)}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 mb-4">
        {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const ds = getDateStr(day);
          const isToday = ds === fmt(new Date());
          const isSel = ds === selected;
          return (
            <button key={day} onClick={() => setSelected(ds)}
              className={`relative aspect-square flex flex-col items-center justify-center rounded-xl text-sm transition
                ${isSel ? "text-white font-bold" : isToday ? "font-bold" : "hover:bg-gray-50"}`}
              style={isSel ? { background: EWHA_GREEN } : {}}>
              {day}
              {hasEvent(day) && !isSel && <span className="absolute bottom-1 w-1 h-1 rounded-full" style={{ background: EWHA_GREEN }} />}
            </button>
          );
        })}
      </div>

      {/* Selected Date Events */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-sm">{fmtDay(new Date(selected + "T00:00"))} 일정</h3>
        <button onClick={openNew} className="flex items-center gap-1 text-sm font-semibold" style={{ color: EWHA_GREEN }}>
          <Plus size={16} /> 추가
        </button>
      </div>

      {dayEvents.length === 0 ? (
        <div className="text-center py-8 text-gray-400 text-sm">일정이 없어요</div>
      ) : (
        <div className="space-y-2">
          {dayEvents.sort((a, b) => a.startTime.localeCompare(b.startTime)).map(ev => (
            <div key={ev.id} className="bg-white border border-gray-100 rounded-xl p-3 flex items-start gap-3 hover:shadow-sm transition">
              <div className="w-1 self-stretch rounded-full mt-0.5" style={{ background: COLORS[ev.category] || EWHA_MID }} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <Badge color={COLORS[ev.category] || EWHA_MID} label={ev.category} />
                  <span className="text-xs text-gray-400">{ev.startTime}–{ev.endTime}</span>
                </div>
                <p className="font-semibold text-sm">{ev.title}</p>
                {ev.location && <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5"><MapPin size={10} />{ev.location}</p>}
                {ev.memo && <p className="text-xs text-gray-500 mt-1">{ev.memo}</p>}
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(ev)} className="p-1 text-gray-300 hover:text-gray-500"><Edit3 size={14} /></button>
                <button onClick={() => handleDelete(ev.id)} className="p-1 text-gray-300 hover:text-red-400"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "일정 수정" : "새 일정"}>
        <Input label="제목" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="일정 제목" />
        <Input label="날짜" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <Input label="시작" type="time" value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })} />
          <Input label="종료" type="time" value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })} />
        </div>
        <Select label="카테고리" options={categories} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
        <Input label="장소" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="선택사항" />
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-600 mb-1">메모</label>
          <textarea className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-800 resize-none" rows={3} value={form.memo} onChange={e => setForm({ ...form, memo: e.target.value })} placeholder="상세 내용" />
        </div>
        <Btn onClick={handleSave} className="w-full">{editing ? "수정 완료" : "일정 추가"}</Btn>
      </Modal>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TAB 2: BUDGET
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function BudgetTab({ records, saveRecords, settings, saveSettings }) {
  const [modal, setModal] = useState(false);
  const [view, setView] = useState("list"); // list | report
  const [form, setForm] = useState({ type: "지출", amount: "", category: "식비", memo: "", date: fmt(new Date()) });

  const now = new Date();
  const monthRecords = useMemo(() =>
    records.filter(r => r.date.startsWith(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`)),
    [records, now]
  );
  const income = monthRecords.filter(r => r.type === "수입").reduce((s, r) => s + r.amount, 0);
  const expense = monthRecords.filter(r => r.type === "지출").reduce((s, r) => s + r.amount, 0);
  const budget = settings.monthlyBudget || 0;
  const budgetLeft = budget - expense;

  const catData = useMemo(() => {
    const m = {};
    monthRecords.filter(r => r.type === "지출").forEach(r => { m[r.category] = (m[r.category] || 0) + r.amount; });
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [monthRecords]);

  const PIE_COLORS = ["#00462A", "#3D7A5F", "#6366F1", "#F59E0B", "#EC4899", "#10B981", "#F97316", "#8B5CF6"];

  const handleAdd = () => {
    if (!form.amount) return;
    saveRecords(prev => [...prev, { ...form, amount: parseInt(form.amount), id: uid() }]);
    setModal(false);
    setForm({ type: "지출", amount: "", category: "식비", memo: "", date: fmt(new Date()) });
  };
  const handleDelete = (id) => saveRecords(prev => prev.filter(r => r.id !== id));

  const [budgetModal, setBudgetModal] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");

  return (
    <div>
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-green-50 rounded-2xl p-4">
          <p className="text-xs text-gray-500 mb-1 flex items-center gap-1"><TrendingUp size={12} /> 수입</p>
          <p className="text-xl font-bold" style={{ color: EWHA_GREEN }}>{comma(income)}원</p>
        </div>
        <div className="bg-red-50 rounded-2xl p-4">
          <p className="text-xs text-gray-500 mb-1 flex items-center gap-1"><TrendingDown size={12} /> 지출</p>
          <p className="text-xl font-bold text-red-500">{comma(expense)}원</p>
        </div>
      </div>

      {/* Budget Bar */}
      {budget > 0 ? (
        <div className="bg-white border border-gray-100 rounded-2xl p-4 mb-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-500">월 예산</span>
            <span className={`font-bold ${budgetLeft < 0 ? "text-red-500" : ""}`} style={budgetLeft >= 0 ? { color: EWHA_GREEN } : {}}>
              {budgetLeft < 0 ? "초과 " : "남은 금액 "}{comma(Math.abs(budgetLeft))}원
            </span>
          </div>
          <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.min((expense / budget) * 100, 100)}%`, background: budgetLeft < 0 ? "#EF4444" : EWHA_GREEN }} />
          </div>
          <p className="text-xs text-gray-400 mt-1 text-right">{comma(expense)} / {comma(budget)}원</p>
        </div>
      ) : (
        <button onClick={() => { setBudgetInput(""); setBudgetModal(true); }} className="w-full border-2 border-dashed border-gray-200 rounded-2xl p-4 mb-4 text-sm text-gray-400 hover:border-green-800 transition">
          <Target size={16} className="inline mr-1" /> 월 예산을 설정해보세요
        </button>
      )}

      {/* View Toggle & Add */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          {["list", "report"].map(v => (
            <button key={v} onClick={() => setView(v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${view === v ? "bg-white shadow text-gray-800" : "text-gray-500"}`}>
              {v === "list" ? "내역" : "리포트"}
            </button>
          ))}
        </div>
        <button onClick={() => setModal(true)} className="flex items-center gap-1 text-sm font-semibold" style={{ color: EWHA_GREEN }}>
          <Plus size={16} /> 기록
        </button>
      </div>

      {view === "list" ? (
        records.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">아직 기록이 없어요</div>
        ) : (
          <div className="space-y-2">
            {[...records].reverse().slice(0, 20).map(r => (
              <div key={r.id} className="bg-white border border-gray-100 rounded-xl p-3 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-xs ${r.type === "수입" ? "bg-green-500" : "bg-red-400"}`}>
                  {r.type === "수입" ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{r.memo || r.category}</p>
                  <p className="text-xs text-gray-400">{r.date} · {r.category}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${r.type === "수입" ? "text-green-600" : "text-red-500"}`}>
                    {r.type === "수입" ? "+" : "-"}{comma(r.amount)}
                  </p>
                </div>
                <button onClick={() => handleDelete(r.id)} className="p-1 text-gray-300 hover:text-red-400"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )
      ) : (
        <div>
          {catData.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">이번 달 지출 데이터가 없어요</div>
          ) : (
            <>
              <div className="bg-white border border-gray-100 rounded-2xl p-4 mb-3">
                <p className="text-sm font-bold mb-3">카테고리별 지출</p>
                <ResponsiveContainer width="100%" height={180}>
                  <RePieChart>
                    <Pie data={catData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={40} paddingAngle={2}>
                      {catData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => comma(v) + "원"} />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {catData.map((c, i) => (
                  <div key={c.name} className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl p-3">
                    <div className="w-3 h-3 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-sm flex-1">{c.name}</span>
                    <span className="text-sm font-bold">{comma(c.value)}원</span>
                    <span className="text-xs text-gray-400">{((c.value / expense) * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Add Record Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="가계부 기록">
        <div className="flex bg-gray-100 rounded-lg p-0.5 mb-3">
          {["지출", "수입"].map(t => (
            <button key={t} onClick={() => setForm({ ...form, type: t })}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition ${form.type === t ? "bg-white shadow" : "text-gray-500"}`}>{t}</button>
          ))}
        </div>
        <Input label="금액" type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="0" />
        <Select label="카테고리" options={form.type === "지출" ? BUDGET_CATS : ["급여", "용돈", "이체", "기타"]} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
        <Input label="날짜" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
        <Input label="메모" value={form.memo} onChange={e => setForm({ ...form, memo: e.target.value })} placeholder="선택사항" />
        <Btn onClick={handleAdd} className="w-full">저장</Btn>
      </Modal>

      {/* Budget Setting Modal */}
      <Modal open={budgetModal} onClose={() => setBudgetModal(false)} title="월 예산 설정">
        <Input label="이번 달 예산 (원)" type="number" value={budgetInput} onChange={e => setBudgetInput(e.target.value)} placeholder="500000" />
        <Btn onClick={() => { saveSettings(prev => ({ ...prev, monthlyBudget: parseInt(budgetInput) || 0 })); setBudgetModal(false); }} className="w-full">설정 완료</Btn>
      </Modal>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TAB 3: STUDY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function StudyTab({ timetable, saveTimetable, plans, savePlans, exams, saveExams }) {
  const [view, setView] = useState("timetable");
  const [modal, setModal] = useState(false);
  const [planModal, setPlanModal] = useState(false);
  const [examModal, setExamModal] = useState(false);
  const [classForm, setClassForm] = useState({ name: "", day: "월", startTime: "09:00", endTime: "10:30", location: "" });
  const [planForm, setPlanForm] = useState({ subject: "", tasks: "", date: fmt(new Date()) });
  const [examForm, setExamForm] = useState({ subject: "", date: fmt(new Date()), startTime: "09:00", endTime: "10:30", location: "", memo: "" });

  // 6:00 AM to 2:00 AM next day = hours 6..23, 0, 1, 2
  const HOURS = useMemo(() => {
    const h = [];
    for (let i = 6; i <= 23; i++) h.push(i);
    for (let i = 0; i <= 2; i++) h.push(i);
    return h;
  }, []);

  const hourToIndex = useCallback((h) => {
    if (h >= 6) return h - 6;
    return (24 - 6) + h; // 0->18, 1->19, 2->20
  }, []);

  const handleAddClass = () => {
    if (!classForm.name.trim()) return;
    saveTimetable(prev => [...prev, { ...classForm, id: uid() }]);
    setModal(false);
    setClassForm({ name: "", day: "월", startTime: "09:00", endTime: "10:30", location: "" });
  };

  const handleAddPlan = () => {
    if (!planForm.subject.trim()) return;
    const tasks = planForm.tasks.split("\n").filter(t => t.trim()).map(t => ({ id: uid(), text: t.trim(), done: false }));
    savePlans(prev => [...prev, { id: uid(), subject: planForm.subject, tasks, date: planForm.date }]);
    setPlanModal(false);
    setPlanForm({ subject: "", tasks: "", date: fmt(new Date()) });
  };

  const handleAddExam = () => {
    if (!examForm.subject.trim()) return;
    saveExams(prev => [...prev, { ...examForm, id: uid() }]);
    setExamModal(false);
    setExamForm({ subject: "", date: fmt(new Date()), startTime: "09:00", endTime: "10:30", location: "", memo: "" });
  };

  const toggleTask = (planId, taskId) => {
    savePlans(prev => prev.map(p => p.id === planId
      ? { ...p, tasks: p.tasks.map(t => t.id === taskId ? { ...t, done: !t.done } : t) }
      : p));
  };

  const deletePlan = (id) => savePlans(prev => prev.filter(p => p.id !== id));
  const deleteClass = (id) => saveTimetable(prev => prev.filter(c => c.id !== id));
  const deleteExam = (id) => saveExams(prev => prev.filter(e => e.id !== id));

  const getDday = (dateStr) => {
    const today = new Date(); today.setHours(0,0,0,0);
    const target = new Date(dateStr + "T00:00"); target.setHours(0,0,0,0);
    const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    if (diff === 0) return "D-DAY";
    if (diff > 0) return `D-${diff}`;
    return `D+${Math.abs(diff)}`;
  };

  const CLASS_COLORS = ["#00462A", "#6366F1", "#F59E0B", "#EC4899", "#10B981", "#8B5CF6", "#3B82F6", "#F97316"];
  const colorMap = useMemo(() => {
    const names = [...new Set(timetable.map(c => c.name))];
    const m = {};
    names.forEach((n, i) => m[n] = CLASS_COLORS[i % CLASS_COLORS.length]);
    return m;
  }, [timetable]);

  const openAddBtn = () => {
    if (view === "timetable") setModal(true);
    else if (view === "plans") setPlanModal(true);
    else setExamModal(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          {[["timetable", "시간표"], ["plans", "공부계획"], ["exams", "시험"]].map(([k, l]) => (
            <button key={k} onClick={() => setView(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${view === k ? "bg-white shadow text-gray-800" : "text-gray-500"}`}>{l}</button>
          ))}
        </div>
        <button onClick={openAddBtn}
          className="flex items-center gap-1 text-sm font-semibold" style={{ color: EWHA_GREEN }}>
          <Plus size={16} /> 추가
        </button>
      </div>

      {view === "timetable" ? (
        <div className="overflow-x-auto">
          <div className="min-w-[500px]">
            {/* Header */}
            <div className="grid grid-cols-6 gap-px mb-1">
              <div className="w-12" />
              {DAYS.slice(0, 5).map(d => <div key={d} className="text-center text-xs font-bold text-gray-500 py-1">{d}</div>)}
            </div>
            {/* Grid */}
            <div className="relative" style={{ height: HOURS.length * 48 }}>
              {HOURS.map((h, i) => (
                <div key={`h-${i}`} className="absolute left-0 right-0 flex items-start" style={{ top: i * 48 }}>
                  <div className="w-12 text-xs text-gray-400 text-right pr-2 -mt-1.5">{String(h).padStart(2,"0")}:00</div>
                  <div className={`flex-1 border-t h-12 ${h === 0 ? "border-gray-300 border-dashed" : "border-gray-100"}`} />
                </div>
              ))}
              {timetable.map(c => {
                const dayIdx = DAYS.slice(0, 5).indexOf(c.day);
                if (dayIdx < 0) return null;
                const [sh, sm] = c.startTime.split(":").map(Number);
                const [eh, em] = c.endTime.split(":").map(Number);
                const startIdx = hourToIndex(sh) + sm / 60;
                const endIdx = hourToIndex(eh) + em / 60;
                const top = startIdx * 48;
                const height = (endIdx - startIdx) * 48;
                const left = `calc(48px + ${dayIdx} * (100% - 48px) / 5 + 2px)`;
                const width = `calc((100% - 48px) / 5 - 4px)`;
                return (
                  <div key={c.id} className="absolute rounded-lg p-1.5 text-white text-xs overflow-hidden group cursor-default"
                    style={{ top, height: Math.max(height, 24), left, width, background: colorMap[c.name] || EWHA_GREEN }}>
                    <p className="font-bold truncate">{c.name}</p>
                    {height > 30 && <p className="opacity-80 truncate">{c.location}</p>}
                    <button onClick={() => deleteClass(c.id)} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition"><X size={12} /></button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : view === "plans" ? (
        <div>
          {plans.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">공부 계획을 추가해보세요</div>
          ) : (
            <div className="space-y-3">
              {[...plans].reverse().map(p => {
                const done = p.tasks.filter(t => t.done).length;
                const total = p.tasks.length;
                return (
                  <div key={p.id} className="bg-white border border-gray-100 rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-bold text-sm">{p.subject}</p>
                        <p className="text-xs text-gray-400">{p.date} · {done}/{total} 완료</p>
                      </div>
                      <button onClick={() => deletePlan(p.id)} className="p-1 text-gray-300 hover:text-red-400"><Trash2 size={14} /></button>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full mb-2">
                      <div className="h-full rounded-full transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%`, background: EWHA_GREEN }} />
                    </div>
                    <div className="space-y-1.5">
                      {p.tasks.map(t => (
                        <button key={t.id} onClick={() => toggleTask(p.id, t.id)}
                          className={`flex items-center gap-2 w-full text-left text-sm py-1 ${t.done ? "text-gray-300 line-through" : "text-gray-700"}`}>
                          <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${t.done ? "border-green-600 bg-green-600" : "border-gray-300"}`}>
                            {t.done && <Check size={12} className="text-white" />}
                          </span>
                          {t.text}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Exams View */
        <div>
          {(!exams || exams.length === 0) ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              <AlertCircle size={32} className="mx-auto mb-2 text-gray-300" />
              시험 일정을 추가해보세요
            </div>
          ) : (
            <div className="space-y-3">
              {[...exams].sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)).map(ex => {
                const dday = getDday(ex.date);
                const isPast = dday.startsWith("D+");
                const isToday = dday === "D-DAY";
                return (
                  <div key={ex.id} className={`bg-white border rounded-2xl p-4 ${isToday ? "border-red-300 bg-red-50/30" : "border-gray-100"}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          isToday ? "bg-red-500 text-white" : isPast ? "bg-gray-200 text-gray-500" : "text-white"}`}
                          style={!isToday && !isPast ? { background: EWHA_GREEN } : {}}>
                          {dday}
                        </span>
                        <div>
                          <p className={`font-bold text-sm ${isPast ? "text-gray-400" : ""}`}>{ex.subject}</p>
                          <p className="text-xs text-gray-400">{ex.date} · {ex.startTime}–{ex.endTime}</p>
                        </div>
                      </div>
                      <button onClick={() => deleteExam(ex.id)} className="p-1 text-gray-300 hover:text-red-400"><Trash2 size={14} /></button>
                    </div>
                    {ex.location && <p className="text-xs text-gray-500 flex items-center gap-1"><MapPin size={10} />{ex.location}</p>}
                    {ex.memo && <p className="text-xs text-gray-500 mt-1">{ex.memo}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Class Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="수업 추가">
        <Input label="수업명" value={classForm.name} onChange={e => setClassForm({ ...classForm, name: e.target.value })} placeholder="경영학원론" />
        <Select label="요일" options={DAYS.slice(0, 5)} value={classForm.day} onChange={e => setClassForm({ ...classForm, day: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <Input label="시작" type="time" value={classForm.startTime} onChange={e => setClassForm({ ...classForm, startTime: e.target.value })} />
          <Input label="종료" type="time" value={classForm.endTime} onChange={e => setClassForm({ ...classForm, endTime: e.target.value })} />
        </div>
        <Input label="강의실" value={classForm.location} onChange={e => setClassForm({ ...classForm, location: e.target.value })} placeholder="포스코관 301호" />
        <Btn onClick={handleAddClass} className="w-full">추가</Btn>
      </Modal>

      {/* Add Plan Modal */}
      <Modal open={planModal} onClose={() => setPlanModal(false)} title="공부 계획 추가">
        <Input label="과목/주제" value={planForm.subject} onChange={e => setPlanForm({ ...planForm, subject: e.target.value })} placeholder="회계원리" />
        <Input label="날짜" type="date" value={planForm.date} onChange={e => setPlanForm({ ...planForm, date: e.target.value })} />
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-600 mb-1">할 일 (줄바꿈으로 구분)</label>
          <textarea className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-800 resize-none" rows={4}
            value={planForm.tasks} onChange={e => setPlanForm({ ...planForm, tasks: e.target.value })}
            placeholder={"챕터 6 정리\n연습문제 풀기\n오답 복습"} />
        </div>
        <Btn onClick={handleAddPlan} className="w-full">추가</Btn>
      </Modal>

      {/* Add Exam Modal */}
      <Modal open={examModal} onClose={() => setExamModal(false)} title="시험 일정 추가">
        <Input label="과목명" value={examForm.subject} onChange={e => setExamForm({ ...examForm, subject: e.target.value })} placeholder="회계원리 중간고사" />
        <Input label="시험 날짜" type="date" value={examForm.date} onChange={e => setExamForm({ ...examForm, date: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <Input label="시작" type="time" value={examForm.startTime} onChange={e => setExamForm({ ...examForm, startTime: e.target.value })} />
          <Input label="종료" type="time" value={examForm.endTime} onChange={e => setExamForm({ ...examForm, endTime: e.target.value })} />
        </div>
        <Input label="시험 장소" value={examForm.location} onChange={e => setExamForm({ ...examForm, location: e.target.value })} placeholder="종합관 대강당" />
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-600 mb-1">메모</label>
          <textarea className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-800 resize-none" rows={2}
            value={examForm.memo} onChange={e => setExamForm({ ...examForm, memo: e.target.value })}
            placeholder="시험 범위, 준비물 등" />
        </div>
        <Btn onClick={handleAddExam} className="w-full">추가</Btn>
      </Modal>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TAB 4: HEALTH
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function HealthTab({ workouts, saveWorkouts, meals, saveMeals }) {
  const [view, setView] = useState("workout");
  const [wModal, setWModal] = useState(false);
  const [mModal, setMModal] = useState(false);
  const [recModal, setRecModal] = useState(false);
  const [wForm, setWForm] = useState({ date: fmt(new Date()), routine: "", exercises: "", memo: "" });
  const [mForm, setMForm] = useState({ date: fmt(new Date()), mealType: "점심", description: "", memo: "" });
  const [dietGoal, setDietGoal] = useState("다이어트");
  const [dietRec, setDietRec] = useState(null);
  const [dietLoading, setDietLoading] = useState(false);

  const handleAddWorkout = () => {
    if (!wForm.routine.trim()) return;
    const exercises = wForm.exercises.split("\n").filter(e => e.trim()).map(e => ({ id: uid(), name: e.trim() }));
    saveWorkouts(prev => [...prev, { id: uid(), date: wForm.date, routine: wForm.routine, exercises, memo: wForm.memo }]);
    setWModal(false);
    setWForm({ date: fmt(new Date()), routine: "", exercises: "", memo: "" });
  };

  const handleAddMeal = () => {
    if (!mForm.description.trim()) return;
    saveMeals(prev => [...prev, { id: uid(), ...mForm }]);
    setMModal(false);
    setMForm({ date: fmt(new Date()), mealType: "점심", description: "", memo: "" });
  };

  const getDietRecommendation = async () => {
    setDietLoading(true);
    setDietRec(null);
    try {
      const recentMeals = meals.slice(-10).map(m => `${m.mealType}: ${m.description}`).join(", ");
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: `당신은 대학생 식단 추천 전문가입니다. 한국 음식 위주로, 대학생이 쉽게 만들거나 구할 수 있는 현실적인 메뉴를 추천하세요.
반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트 없이 JSON만 출력하세요.
{"meals":[{"type":"아침","menu":"메뉴명","desc":"간단 설명","cal":"예상 칼로리"},{"type":"점심","menu":"메뉴명","desc":"간단 설명","cal":"예상 칼로리"},{"type":"저녁","menu":"메뉴명","desc":"간단 설명","cal":"예상 칼로리"},{"type":"간식","menu":"메뉴명","desc":"간단 설명","cal":"예상 칼로리"}],"tip":"한줄 식단 팁"}`,
          messages: [{ role: "user", content: `목표: ${dietGoal}\n최근 식단: ${recentMeals || "없음"}\n오늘 하루 추천 식단을 알려줘.` }]
        })
      });
      const data = await response.json();
      const text = data.content?.map(c => c.text || "").join("") || "";
      const clean = text.replace(/```json|```/g, "").trim();
      setDietRec(JSON.parse(clean));
    } catch { setDietRec({ error: true }); }
    setDietLoading(false);
  };

  const applyRecommendation = (meal) => {
    saveMeals(prev => [...prev, { id: uid(), date: fmt(new Date()), mealType: meal.type, description: meal.menu, memo: `${meal.desc} (${meal.cal})` }]);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          {[["workout", "운동"], ["meal", "식단"], ["recommend", "추천"]].map(([k, l]) => (
            <button key={k} onClick={() => setView(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${view === k ? "bg-white shadow text-gray-800" : "text-gray-500"}`}>{l}</button>
          ))}
        </div>
        {view !== "recommend" && (
          <button onClick={() => view === "workout" ? setWModal(true) : setMModal(true)}
            className="flex items-center gap-1 text-sm font-semibold" style={{ color: EWHA_GREEN }}>
            <Plus size={16} /> 추가
          </button>
        )}
      </div>

      {view === "workout" ? (
        workouts.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            <Dumbbell size={32} className="mx-auto mb-2 text-gray-300" />
            운동 기록을 추가해보세요
          </div>
        ) : (
          <div className="space-y-3">
            {[...workouts].reverse().map(w => (
              <div key={w.id} className="bg-white border border-gray-100 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: EWHA_LIGHT }}>
                      <Dumbbell size={14} style={{ color: EWHA_GREEN }} />
                    </div>
                    <div>
                      <p className="font-bold text-sm">{w.routine}</p>
                      <p className="text-xs text-gray-400">{w.date}</p>
                    </div>
                  </div>
                  <button onClick={() => saveWorkouts(prev => prev.filter(x => x.id !== w.id))} className="p-1 text-gray-300 hover:text-red-400"><Trash2 size={14} /></button>
                </div>
                {w.exercises.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {w.exercises.map(e => (
                      <span key={e.id} className="px-2.5 py-1 text-xs rounded-full font-medium" style={{ background: EWHA_LIGHT, color: EWHA_GREEN }}>{e.name}</span>
                    ))}
                  </div>
                )}
                {w.memo && <p className="text-xs text-gray-500 mt-2">{w.memo}</p>}
              </div>
            ))}
          </div>
        )
      ) : view === "meal" ? (
        meals.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            <Utensils size={32} className="mx-auto mb-2 text-gray-300" />
            식단 기록을 추가해보세요
          </div>
        ) : (
          <div className="space-y-3">
            {[...meals].reverse().map(m => (
              <div key={m.id} className="bg-white border border-gray-100 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{m.mealType === "아침" ? "🌅" : m.mealType === "점심" ? "☀️" : m.mealType === "저녁" ? "🌙" : "🍪"}</span>
                    <div>
                      <p className="font-bold text-sm">{m.mealType}</p>
                      <p className="text-xs text-gray-400">{m.date}</p>
                    </div>
                  </div>
                  <button onClick={() => saveMeals(prev => prev.filter(x => x.id !== m.id))} className="p-1 text-gray-300 hover:text-red-400"><Trash2 size={14} /></button>
                </div>
                <p className="text-sm text-gray-700 mt-2">{m.description}</p>
                {m.memo && <p className="text-xs text-gray-500 mt-1">{m.memo}</p>}
              </div>
            ))}
          </div>
        )
      ) : (
        /* Diet Recommendation View */
        <div>
          <div className="bg-white border border-gray-100 rounded-2xl p-4 mb-4">
            <p className="text-sm font-bold mb-3 flex items-center gap-1.5"><Leaf size={14} style={{ color: EWHA_GREEN }} /> 오늘의 맞춤 식단 추천</p>
            <div className="flex gap-2 mb-3">
              {["다이어트", "벌크업", "균형식", "저예산"].map(g => (
                <button key={g} onClick={() => setDietGoal(g)}
                  className={`px-3 py-1.5 text-xs rounded-full font-medium transition ${dietGoal === g ? "text-white" : "bg-gray-100 text-gray-600"}`}
                  style={dietGoal === g ? { background: EWHA_GREEN } : {}}>
                  {g}
                </button>
              ))}
            </div>
            <Btn onClick={getDietRecommendation} disabled={dietLoading} className="w-full">
              {dietLoading ? "추천 중..." : <><Sparkles size={14} /> AI 식단 추천받기</>}
            </Btn>
          </div>

          {dietLoading && (
            <div className="text-center py-8">
              <div className="w-8 h-8 rounded-full mx-auto mb-2 animate-spin border-2 border-gray-200" style={{ borderTopColor: EWHA_GREEN }} />
              <p className="text-sm text-gray-400">맞춤 식단을 만들고 있어요...</p>
            </div>
          )}

          {dietRec && !dietRec.error && (
            <div className="space-y-2.5">
              {dietRec.meals?.map((meal, i) => (
                <div key={i} className="bg-white border border-gray-100 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{meal.type === "아침" ? "🌅" : meal.type === "점심" ? "☀️" : meal.type === "저녁" ? "🌙" : "🍪"}</span>
                      <div>
                        <p className="font-bold text-sm">{meal.type}</p>
                        <p className="text-xs text-gray-400">{meal.cal}</p>
                      </div>
                    </div>
                    <button onClick={() => applyRecommendation(meal)}
                      className="px-2.5 py-1 text-xs rounded-full font-medium" style={{ background: EWHA_LIGHT, color: EWHA_GREEN }}>
                      <Plus size={10} className="inline mr-0.5" />식단에 추가
                    </button>
                  </div>
                  <p className="text-sm font-medium text-gray-800">{meal.menu}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{meal.desc}</p>
                </div>
              ))}
              {dietRec.tip && (
                <div className="bg-green-50 rounded-2xl p-3 mt-2">
                  <p className="text-xs font-medium" style={{ color: EWHA_GREEN }}>💡 {dietRec.tip}</p>
                </div>
              )}
            </div>
          )}

          {dietRec?.error && (
            <div className="text-center py-8 text-gray-400 text-sm">추천을 불러오지 못했어요. 다시 시도해주세요.</div>
          )}
        </div>
      )}

      {/* Workout Modal */}
      <Modal open={wModal} onClose={() => setWModal(false)} title="운동 기록">
        <Input label="날짜" type="date" value={wForm.date} onChange={e => setWForm({ ...wForm, date: e.target.value })} />
        <Input label="루틴명" value={wForm.routine} onChange={e => setWForm({ ...wForm, routine: e.target.value })} placeholder="상체 운동 / 하체 운동 / 유산소" />
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-600 mb-1">운동 목록 (줄바꿈으로 구분)</label>
          <textarea className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-800 resize-none" rows={4}
            value={wForm.exercises} onChange={e => setWForm({ ...wForm, exercises: e.target.value })}
            placeholder={"벤치프레스 4x10\n덤벨 숄더프레스 3x12\n사이드 레터럴 레이즈 3x15"} />
        </div>
        <Input label="메모" value={wForm.memo} onChange={e => setWForm({ ...wForm, memo: e.target.value })} placeholder="컨디션, 체중 등" />
        <Btn onClick={handleAddWorkout} className="w-full">저장</Btn>
      </Modal>

      {/* Meal Modal */}
      <Modal open={mModal} onClose={() => setMModal(false)} title="식단 기록">
        <Input label="날짜" type="date" value={mForm.date} onChange={e => setMForm({ ...mForm, date: e.target.value })} />
        <Select label="식사" options={MEAL_TYPES} value={mForm.mealType} onChange={e => setMForm({ ...mForm, mealType: e.target.value })} />
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-600 mb-1">식단 내용</label>
          <textarea className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-800 resize-none" rows={3}
            value={mForm.description} onChange={e => setMForm({ ...mForm, description: e.target.value })}
            placeholder="현미밥, 닭가슴살 샐러드, 두부김치" />
        </div>
        <Input label="메모" value={mForm.memo} onChange={e => setMForm({ ...mForm, memo: e.target.value })} placeholder="칼로리, 느낀 점 등" />
        <Btn onClick={handleAddMeal} className="w-full">저장</Btn>
      </Modal>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TAB 5: AI ASSISTANT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function AITab({ events, records, plans, workouts, meals, userSettings, saveEvents, saveRecords, savePlans, saveWorkouts, saveMeals }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);

  // Voice Recognition Setup
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.lang = "ko-KR";
      rec.continuous = false;
      rec.interimResults = true;
      rec.onresult = (e) => {
        const transcript = Array.from(e.results).map(r => r[0].transcript).join("");
        setInput(transcript);
        if (e.results[0].isFinal) {
          setIsListening(false);
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      setRecognition(rec);
    }
  }, []);

  const toggleVoice = () => {
    if (!recognition) return;
    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      setInput("");
      recognition.start();
      setIsListening(true);
    }
  };

  const today = fmt(new Date());
  const todayEvents = events.filter(e => e.date === today);
  const todayMeals = meals.filter(m => m.date === today);
  const todayWorkouts = workouts.filter(w => w.date === today);
  const todayPlans = plans.filter(p => p.date === today);
  const incompleteTasks = todayPlans.flatMap(p => p.tasks.filter(t => !t.done));

  // Generate briefing
  const getBriefing = useCallback(() => {
    const lines = [`☀️ 좋은 하루 보내세요!`, ""];
    if (todayEvents.length) {
      lines.push(`📅 오늘 일정 ${todayEvents.length}개:`);
      todayEvents.sort((a, b) => a.startTime.localeCompare(b.startTime)).forEach(e =>
        lines.push(`  • ${e.startTime} ${e.title} (${e.category})`));
      lines.push("");
    } else lines.push("📅 오늘은 등록된 일정이 없어요.\n");

    if (todayPlans.length) {
      const total = todayPlans.reduce((s, p) => s + p.tasks.length, 0);
      const done = todayPlans.reduce((s, p) => s + p.tasks.filter(t => t.done).length, 0);
      lines.push(`📚 공부 계획: ${done}/${total} 완료`);
      if (incompleteTasks.length > 0) {
        incompleteTasks.slice(0, 5).forEach(t => lines.push(`  • ${t.text}`));
      }
      lines.push("");
    }

    if (todayWorkouts.length) {
      lines.push(`💪 오늘 운동: ${todayWorkouts.map(w => w.routine).join(", ")}`);
      lines.push("");
    }

    const now = new Date();
    const monthRecords = records.filter(r => r.date.startsWith(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`) && r.type === "지출");
    if (monthRecords.length) {
      const total = monthRecords.reduce((s, r) => s + r.amount, 0);
      lines.push(`💰 이번 달 지출: ${comma(total)}원`);
    }

    return lines.join("\n");
  }, [todayEvents, todayPlans, todayWorkouts, incompleteTasks, records]);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{ role: "assistant", text: getBriefing(), time: new Date().toLocaleTimeString("ko", { hour: "2-digit", minute: "2-digit" }) }]);
    }
  }, []);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: userMsg, time: new Date().toLocaleTimeString("ko", { hour: "2-digit", minute: "2-digit" }) }]);
    setLoading(true);

    try {
      const context = `오늘 날짜: ${today}
오늘 일정: ${JSON.stringify(todayEvents.map(e => `${e.startTime} ${e.title}(${e.category})`))}
오늘 공부 계획: ${JSON.stringify(todayPlans.map(p => `${p.subject}: ${p.tasks.map(t => `${t.text}(${t.done ? "완료" : "미완"})`).join(",")}`))}
오늘 운동: ${JSON.stringify(todayWorkouts.map(w => w.routine))}
오늘 식단: ${JSON.stringify(todayMeals.map(m => `${m.mealType}: ${m.description}`))}
이번달 지출: ${comma(records.filter(r => r.type === "지출" && r.date.startsWith(today.slice(0, 7))).reduce((s, r) => s + r.amount, 0))}원`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: `당신은 '어씨'라는 대학생 비서 앱의 AI 어시스턴트입니다. 친근하고 따뜻한 말투로 대화하세요. 이모지를 적절히 사용하세요.

사용자가 일정 추가를 요청하면 JSON으로 응답하세요:
{"action":"add_event","data":{"title":"...","date":"YYYY-MM-DD","startTime":"HH:MM","endTime":"HH:MM","category":"약속|알바|수업","memo":"","location":""}}

가계부 기록 요청:
{"action":"add_record","data":{"type":"지출|수입","amount":숫자,"category":"식비|교통|쇼핑|카페|문화|교육|통신|기타|급여|용돈|이체","memo":"","date":"YYYY-MM-DD"}}

그 외에는 자연스럽게 대화하고 일정/가계부/공부 관련 조언을 해주세요.
JSON 응답시에는 JSON만 출력하세요. 일반 대화에는 JSON을 포함하지 마세요.

현재 상태:
${context}`,
          messages: [{ role: "user", content: userMsg }]
        })
      });

      const data = await response.json();
      let reply = data.content?.map(c => c.text || "").join("") || "죄송해요, 잠시 후 다시 시도해주세요.";

      // Try to parse action
      try {
        const parsed = JSON.parse(reply);
        if (parsed.action === "add_event" && parsed.data) {
          await saveEvents(prev => [...prev, { ...parsed.data, id: uid() }]);
          reply = `✅ 일정을 추가했어요!\n📅 ${parsed.data.date} ${parsed.data.startTime}\n${parsed.data.title} (${parsed.data.category})`;
        } else if (parsed.action === "add_record" && parsed.data) {
          await saveRecords(prev => [...prev, { ...parsed.data, id: uid() }]);
          reply = `✅ 가계부에 기록했어요!\n💰 ${parsed.data.type} ${comma(parsed.data.amount)}원 (${parsed.data.category})`;
        }
      } catch {}

      setMessages(prev => [...prev, { role: "assistant", text: reply, time: new Date().toLocaleTimeString("ko", { hour: "2-digit", minute: "2-digit" }) }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: "assistant", text: "네트워크 오류가 발생했어요. 다시 시도해주세요 😅", time: new Date().toLocaleTimeString("ko", { hour: "2-digit", minute: "2-digit" }) }]);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 180px)" }}>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap ${
              m.role === "user" ? "text-white rounded-br-md" : "bg-gray-100 text-gray-800 rounded-bl-md"}`}
              style={m.role === "user" ? { background: EWHA_GREEN } : {}}>
              {m.text}
              <p className={`text-[10px] mt-1 ${m.role === "user" ? "text-green-200" : "text-gray-400"}`}>{m.time}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 px-4 py-3 rounded-2xl rounded-bl-md">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {["오늘 일정 알려줘", "이번 달 지출 요약", "응원 한마디"].map(q => (
          <button key={q} onClick={() => { setInput(q); }}
            className="flex-shrink-0 px-3 py-1.5 text-xs rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50">{q}</button>
        ))}
      </div>

      {/* Input */}
      <div className="flex gap-2 pt-2 border-t border-gray-100">
        <button onClick={toggleVoice} disabled={!recognition}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition flex-shrink-0 ${isListening ? "animate-pulse" : ""}`}
          style={{ background: isListening ? "#EF4444" : EWHA_LIGHT, color: isListening ? "white" : EWHA_GREEN }}>
          {isListening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
        <input className="flex-1 px-4 py-2.5 bg-gray-100 rounded-full text-sm focus:outline-none"
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSend()}
          placeholder={isListening ? "듣고 있어요..." : "메시지를 입력하세요..."} />
        <button onClick={handleSend} disabled={loading || !input.trim()}
          className="w-10 h-10 rounded-full flex items-center justify-center text-white transition disabled:opacity-40 flex-shrink-0"
          style={{ background: EWHA_GREEN }}>
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SETTINGS MODAL
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function SettingsModal({ open, onClose, settings, saveSettings, categories, saveCategories, alarms, saveAlarms }) {
  const [newCat, setNewCat] = useState("");
  const [alarmModal, setAlarmModal] = useState(false);
  const [alarmForm, setAlarmForm] = useState({ time: "07:00", label: "", repeatDays: [], active: true });

  const handleAddAlarm = () => {
    if (!alarmForm.time) return;
    saveAlarms(prev => [...prev, { ...alarmForm, id: uid(), label: alarmForm.label || `알람 ${alarmForm.time}` }]);
    setAlarmModal(false);
    setAlarmForm({ time: "07:00", label: "", repeatDays: [], active: true });
  };

  const toggleAlarm = (id) => saveAlarms(prev => prev.map(a => a.id === id ? { ...a, active: !a.active } : a));
  const deleteAlarm = (id) => saveAlarms(prev => prev.filter(a => a.id !== id));

  const toggleRepeatDay = (day) => {
    setAlarmForm(prev => ({
      ...prev,
      repeatDays: prev.repeatDays.includes(day)
        ? prev.repeatDays.filter(d => d !== day)
        : [...prev.repeatDays, day]
    }));
  };

  return (
    <>
    <Modal open={open} onClose={onClose} title="설정">
      {/* Alarms Section */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-bold flex items-center gap-1"><Bell size={14} /> 알람</p>
          <button onClick={() => setAlarmModal(true)} className="text-xs font-semibold" style={{ color: EWHA_GREEN }}>
            <Plus size={14} className="inline" /> 추가
          </button>
        </div>
        {(!alarms || alarms.length === 0) ? (
          <p className="text-xs text-gray-400 py-2">설정된 알람이 없어요</p>
        ) : (
          <div className="space-y-2">
            {alarms.map(a => (
              <div key={a.id} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                <div className="flex-1 min-w-0">
                  <p className={`text-lg font-bold tabular-nums ${a.active ? "text-gray-800" : "text-gray-300"}`}>{a.time}</p>
                  <div className="flex items-center gap-1.5">
                    <p className={`text-xs ${a.active ? "text-gray-500" : "text-gray-300"}`}>{a.label}</p>
                    {a.repeatDays?.length > 0 && (
                      <span className="text-[10px] text-gray-400">· {a.repeatDays.join(" ")}</span>
                    )}
                  </div>
                </div>
                <button onClick={() => toggleAlarm(a.id)}
                  className={`w-11 h-6 rounded-full transition-all relative ${a.active ? "" : "bg-gray-200"}`}
                  style={a.active ? { background: EWHA_GREEN } : {}}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${a.active ? "left-5.5 translate-x-0" : "left-0.5"}`}
                    style={a.active ? { left: "calc(100% - 22px)" } : { left: 2 }} />
                </button>
                <button onClick={() => deleteAlarm(a.id)} className="p-1 text-gray-300 hover:text-red-400"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-gray-100 pt-4 mb-4">
        <p className="text-sm font-bold mb-2 flex items-center gap-1"><Sun size={14} /> 기상 시간</p>
        <input type="time" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm"
          value={settings.wakeTime || "07:00"} onChange={e => saveSettings(prev => ({ ...prev, wakeTime: e.target.value }))} />
      </div>
      <div className="mb-4">
        <p className="text-sm font-bold mb-2 flex items-center gap-1"><Moon size={14} /> 취침 시간</p>
        <input type="time" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm"
          value={settings.sleepTime || "23:00"} onChange={e => saveSettings(prev => ({ ...prev, sleepTime: e.target.value }))} />
      </div>
      <div className="mb-4">
        <p className="text-sm font-bold mb-2 flex items-center gap-1"><Target size={14} /> 월 예산</p>
        <input type="number" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm" placeholder="500000"
          value={settings.monthlyBudget || ""} onChange={e => saveSettings(prev => ({ ...prev, monthlyBudget: parseInt(e.target.value) || 0 }))} />
      </div>
      <div>
        <p className="text-sm font-bold mb-2 flex items-center gap-1"><Tag size={14} /> 캘린더 카테고리</p>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {categories.map(c => (
            <span key={c} className="flex items-center gap-1 px-2.5 py-1 text-xs rounded-full font-medium" style={{ background: EWHA_LIGHT, color: EWHA_GREEN }}>
              {c}
              {!["약속", "알바", "수업"].includes(c) && (
                <button onClick={() => saveCategories(prev => prev.filter(x => x !== c))} className="hover:text-red-500"><X size={10} /></button>
              )}
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm" value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="새 카테고리" />
          <Btn onClick={() => { if (newCat.trim() && !categories.includes(newCat.trim())) { saveCategories(prev => [...prev, newCat.trim()]); setNewCat(""); } }}>추가</Btn>
        </div>
      </div>
    </Modal>

    {/* Add Alarm Modal */}
    <Modal open={alarmModal} onClose={() => setAlarmModal(false)} title="알람 추가">
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-600 mb-1">시간</label>
        <input type="time" className="w-full px-4 py-4 border border-gray-200 rounded-xl text-2xl font-bold text-center"
          value={alarmForm.time} onChange={e => setAlarmForm({ ...alarmForm, time: e.target.value })} />
      </div>
      <Input label="알람 이름" value={alarmForm.label} onChange={e => setAlarmForm({ ...alarmForm, label: e.target.value })} placeholder="기상 알람, 수업 알람 등" />
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-600 mb-2">반복 요일</label>
        <div className="flex gap-1.5">
          {DAYS.map(d => (
            <button key={d} onClick={() => toggleRepeatDay(d)}
              className={`w-9 h-9 rounded-full text-xs font-bold transition ${
                alarmForm.repeatDays.includes(d) ? "text-white" : "bg-gray-100 text-gray-500"}`}
              style={alarmForm.repeatDays.includes(d) ? { background: EWHA_GREEN } : {}}>
              {d}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-1">
          {alarmForm.repeatDays.length === 0 ? "반복 없음 (1회)" : alarmForm.repeatDays.length === 7 ? "매일" : `매주 ${alarmForm.repeatDays.join(", ")}`}
        </p>
      </div>
      <Btn onClick={handleAddAlarm} className="w-full">알람 추가</Btn>
    </Modal>
    </>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN APP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const TABS = [
  { key: "calendar", label: "캘린더", icon: Calendar },
  { key: "budget", label: "가계부", icon: DollarSign },
  { key: "study", label: "공부", icon: BookOpen },
  { key: "health", label: "헬스", icon: Dumbbell },
  { key: "ai", label: "AI 비서", icon: MessageCircle },
];

export default function App() {
  const [tab, setTab] = useState("calendar");
  const [settingsOpen, setSettingsOpen] = useState(false);

  // All data stores
  const [events, saveEvents, evLoaded] = useStore("ussee-events", []);
  const [records, saveRecords, recLoaded] = useStore("ussee-records", []);
  const [timetable, saveTimetable] = useStore("ussee-timetable", []);
  const [plans, savePlans] = useStore("ussee-plans", []);
  const [workouts, saveWorkouts] = useStore("ussee-workouts", []);
  const [meals, saveMeals] = useStore("ussee-meals", []);
  const [exams, saveExams] = useStore("ussee-exams", []);
  const [alarms, saveAlarms] = useStore("ussee-alarms", []);
  const [settings, saveSettings] = useStore("ussee-settings", { wakeTime: "07:00", sleepTime: "23:00", monthlyBudget: 0 });
  const [categories, saveCategories] = useStore("ussee-categories", ["약속", "알바", "수업"]);

  if (!evLoaded || !recLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#FAFBFC" }}>
        <div className="text-center">
          <div className="w-12 h-12 rounded-full mx-auto mb-3 animate-pulse flex items-center justify-center" style={{ background: EWHA_GREEN }}>
            <Sparkles size={24} className="text-white" />
          </div>
          <p className="text-sm text-gray-500">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FAFBFC", fontFamily: "'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif" }}>

      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-gray-100 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="data:image/png;base64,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" alt="UsSee" className="w-8 h-8 rounded-lg" />
          <h1 className="text-lg font-bold tracking-tight" style={{ color: EWHA_GREEN }}>UsSee</h1>
        </div>
        <button onClick={() => setSettingsOpen(true)} className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
          <Settings size={20} />
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto px-4 py-4 pb-24">
        {tab === "calendar" && <CalendarTab events={events} saveEvents={saveEvents} categories={categories} />}
        {tab === "budget" && <BudgetTab records={records} saveRecords={saveRecords} settings={settings} saveSettings={saveSettings} />}
        {tab === "study" && <StudyTab timetable={timetable} saveTimetable={saveTimetable} plans={plans} savePlans={savePlans} exams={exams} saveExams={saveExams} />}
        {tab === "health" && <HealthTab workouts={workouts} saveWorkouts={saveWorkouts} meals={meals} saveMeals={saveMeals} />}
        {tab === "ai" && <AITab events={events} records={records} plans={plans} workouts={workouts} meals={meals}
          userSettings={settings} saveEvents={saveEvents} saveRecords={saveRecords} savePlans={savePlans} saveWorkouts={saveWorkouts} saveMeals={saveMeals} />}
      </main>

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 px-2 pb-safe">
        <div className="flex items-center justify-around max-w-lg mx-auto">
          {TABS.map(t => {
            const active = tab === t.key;
            const Icon = t.icon;
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex flex-col items-center py-2 px-3 transition ${active ? "opacity-100" : "opacity-40"}`}>
                <Icon size={22} style={active ? { color: EWHA_GREEN } : { color: "#6B7280" }} strokeWidth={active ? 2.5 : 1.5} />
                <span className="text-[10px] font-medium mt-0.5" style={active ? { color: EWHA_GREEN } : { color: "#6B7280" }}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Settings */}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)}
        settings={settings} saveSettings={saveSettings} categories={categories} saveCategories={saveCategories}
        alarms={alarms} saveAlarms={saveAlarms} />
    </div>
  );
}
