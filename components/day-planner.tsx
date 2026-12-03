'use client';
import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, GripVertical, Plus, X } from 'lucide-react';
import { dateKey, activityDate } from '../lib/activity';
import { remaining, formatFocusTime, taskColor, type Task } from '../lib/pomodoro';
const MIME = 'application/x-pomopomo-task';
type Draft = { taskId: string; date: string; sourceDate?: string; count: string };
type Props = { tasks: Task[]; ready: boolean; onAssign: (taskId: string, date: string, pomos: number, sourceDate?: string) => string | null };
export function DayPlanner({ tasks, ready, onAssign }: Props) {
  const [anchor, setAnchor] = useState<Date | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [over, setOver] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { setAnchor(activityDate(new Date())); }, []);
  useEffect(() => { if (draft) dialog.current?.showModal(); }, [draft !== null]);
  const open = (next: Draft) => { if (ready) { setError(''); setDraft(next); } };
  const close = () => { dialog.current?.close(); setDraft(null); setError(''); };
  const available = (task: Task) => remaining(task) - (task.plan ?? []).reduce((sum, slot) => sum + slot.pomos, 0);
  const dragged = (event: React.DragEvent, taskId: string, sourceDate?: string) => {
    if (!ready) { event.preventDefault(); return; }
    event.dataTransfer.setData(MIME, JSON.stringify({ taskId, sourceDate }));
    event.dataTransfer.effectAllowed = sourceDate ? 'move' : 'copy';
  };
  const days = anchor ? Array.from({ length: 7 }, (_, offset) => new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + offset, 12)) : [];
  const move = (offset: number) => anchor && setAnchor(new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + offset, 12));
  const task = tasks.find(task => task.id === draft?.taskId);
  const existing = task?.plan?.find(slot => slot.date === draft?.date)?.pomos ?? 0;
  const source = task?.plan?.find(slot => slot.date === draft?.sourceDate)?.pomos ?? 0;
  const maximum = task ? draft?.sourceDate ? draft.sourceDate !== draft.date ? source : available(task) + existing : available(task) : 0;
  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const count = Number(draft.count) + (draft.sourceDate ? 0 : existing);
    const result = onAssign(draft.taskId, draft.date, count, draft.sourceDate);
    if (result) setError(result); else { if (!days.some(day => dateKey(day) === draft.date)) setAnchor(new Date(`${draft.date}T12:00:00`)); close(); }
  }
  return <section className="day-planner" aria-labelledby="planner-title">
    <div className="planner-heading"><div><h2 id="planner-title"><CalendarDays size={18} /> Day planner</h2><p>Drag a task onto a day, then choose how many pomos.</p></div><div className="planner-navigation"><button aria-label="Previous seven days" onClick={() => move(-7)}><ChevronLeft size={18} /></button><input type="date" aria-label="First planner day" value={anchor ? dateKey(anchor) : ''} onChange={event => { if (event.target.value) setAnchor(new Date(`${event.target.value}T12:00:00`)); }} /><button aria-label="Next seven days" onClick={() => move(7)}><ChevronRight size={18} /></button><button onClick={() => setAnchor(activityDate(new Date()))}>Today</button></div></div>
    <div className="planner-pool" aria-label="Unassigned pomodoros">{tasks.filter(task => available(task) > 0).map(task => <button key={task.id} disabled={!ready || !anchor} draggable={ready} onDragStart={event => dragged(event, task.id)} onDragEnd={() => setOver('')} onClick={() => anchor && open({ taskId: task.id, date: dateKey(anchor), count: '1' })} className="planner-source" style={{ borderLeftColor: taskColor(task.color) }} aria-label={`Plan ${task.name}, ${available(task)} pomodoros available`}><GripVertical size={15} /><span>{task.name}</span><strong>{available(task)} left to plan</strong></button>)}{tasks.every(task => available(task) === 0) && <p>{tasks.some(task => remaining(task) > 0) ? 'All remaining pomos are assigned. Drag a planned card to move some.' : 'Add unfinished tasks to start planning.'}</p>}</div>
    <div className="planner-days">{days.map(day => {
      const key = dateKey(day), items = tasks.flatMap(task => { const slot = task.plan?.find(slot => slot.date === key); return slot ? [{ task, pomos: slot.pomos }] : []; });
      const total = items.reduce((sum, item) => sum + item.pomos, 0);
      return <section key={key} className={`planner-day ${over === key ? 'drag-over' : ''}`} aria-label={day.toLocaleDateString(undefined, { dateStyle: 'full' })} onDragOver={event => { if (ready && event.dataTransfer.types.includes(MIME)) { event.preventDefault(); setOver(key); } }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(''); }} onDrop={event => {
        event.preventDefault(); setOver(''); if (!ready) return;
        try { const value = JSON.parse(event.dataTransfer.getData(MIME)); if (typeof value.taskId === 'string' && tasks.some(task => task.id === value.taskId) && (!value.sourceDate || typeof value.sourceDate === 'string')) open({ taskId: value.taskId, sourceDate: value.sourceDate, date: key, count: value.sourceDate === key ? String(tasks.find(task => task.id === value.taskId)?.plan?.find(slot => slot.date === key)?.pomos ?? 1) : '1' }); } catch { /* Ignore unrelated drags. */ }
      }}><div className="planner-day-title"><span>{day.toLocaleDateString(undefined, { weekday: 'short' })}</span><strong>{day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</strong><small>{total} pomos · {formatFocusTime(total)}</small></div>
        <div className="planner-slots">{items.map(({ task, pomos }) => <div key={task.id} className="planner-slot" draggable={ready} onDragStart={event => dragged(event, task.id, key)} onDragEnd={() => setOver('')} style={{ borderLeftColor: taskColor(task.color) }}><button className="planner-slot-edit" disabled={!ready} onClick={() => open({ taskId: task.id, sourceDate: key, date: key, count: String(pomos) })} aria-label={`Edit ${pomos} pomodoros of ${task.name} on ${key}`}><span>{task.name}</span><strong>{pomos} {pomos === 1 ? 'pomo' : 'pomos'}</strong></button><button className="planner-unassign" disabled={!ready} aria-label={`Unassign ${task.name} from ${key}`} onClick={() => { const result = onAssign(task.id, key, 0); if (result) setError(result); }}><X size={13} /></button></div>)}</div>
        <button className="planner-add" disabled={!ready || !tasks.some(task => available(task) > 0)} onClick={() => open({ taskId: tasks.find(task => available(task) > 0)!.id, date: key, count: '1' })}><Plus size={14} /> Plan pomos</button>
      </section>;
    })}</div>
    <p className="planner-note">Only remaining pomos are reserved. Completing one clears it from the earliest planned day.</p>
    {error && !draft && <p role="alert" className="panel-error">{error}</p>}
    {draft && <dialog ref={dialog} className="planner-dialog" aria-labelledby="assign-title" onCancel={event => { event.preventDefault(); close(); }}><form onSubmit={save}><div className="planner-heading"><h2 id="assign-title">{draft.sourceDate ? 'Edit planned pomos' : 'Plan pomodoros'}</h2><button type="button" aria-label="Close planner" onClick={close}><X size={19} /></button></div><label>Task<select value={draft.taskId} disabled={!!draft.sourceDate} onChange={event => { setDraft({ ...draft, taskId: event.target.value, count: '1' }); setError(''); }}>{tasks.filter(task => remaining(task) > 0).map(task => <option key={task.id} value={task.id}>{task.name}</option>)}</select></label><label>Day<input type="date" value={draft.date} required onChange={event => { setDraft({ ...draft, date: event.target.value }); setError(''); }} /></label><label>Pomodoros<input type="number" min={draft.sourceDate === draft.date ? 0 : 1} max={maximum} step="1" value={draft.count} required autoFocus onChange={event => setDraft({ ...draft, count: event.target.value })} /></label><p>{maximum} available{task ? ` · ${formatFocusTime(Number(draft.count) || 0)} focus time` : ''}</p>{draft.sourceDate && draft.sourceDate !== draft.date && <p>Moves this many pomos from {draft.sourceDate}; the rest stay there.</p>}{error && <p role="alert" className="panel-error">{error}</p>}<div className="panel-actions"><button type="button" className="panel-cancel" onClick={close}>Cancel</button><button type="submit" className="primary" disabled={!ready || !task || !draft.date || maximum === 0 && draft.count !== '0'}>Save plan</button></div></form></dialog>}
  </section>;
}
