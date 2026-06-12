import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Building2, LogOut, Clock, Coffee, LogIn as LogInIcon, LogOut as LogOutIcon, CalendarDays, ListTodo, BarChart3, Bell, Plus, FileText, Code, Download, FolderOpen } from 'lucide-react';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { WorkResult, WorkRemarks } from '@/types';

const EmployeeDashboard = () => {
  const { user, logout } = useAuth();
  const {
    holidays, notes, checkIns, leaves, tasks, workRecords, sharedFiles,
    addCheckIn, updateCheckIn, getTodayCheckIn,
    addWorkRecord, addNote, employees, updateTask,
  } = useData();
  const navigate = useNavigate();

  const [timer, setTimer] = useState(0);
  const [breakTimer, setBreakTimer] = useState(0);
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [activeTab, setActiveTab] = useState('work');

  // Notification: track last seen counts per employee
  const seenKey = `seen_counts_${user?.id}`;
  const [seenCounts, setSeenCounts] = useState<{ tasks: number; notices: number }>(() => {
    try {
      const raw = localStorage.getItem(seenKey);
      return raw ? JSON.parse(raw) : { tasks: 0, notices: 0 };
    } catch { return { tasks: 0, notices: 0 }; }
  });

  // Work record form
  const [newWork, setNewWork] = useState({
    jobId: '', words: '', result: 'Submitted' as WorkResult, remarks: 'Fresh' as WorkRemarks,
  });

  // Software work record form
  const [newSoftwareWork, setNewSoftwareWork] = useState({
    projectName: '', taskDescription: '', hoursWorked: '',
  });

  const isDeveloper = user?.role === 'Developer';

  // BDM note state
  const [bdmNote, setBdmNote] = useState({ title: '', content: '', target: 'all' });

  const todayRecord = getTodayCheckIn(user?.id || '');
  const isCheckedIn = todayRecord && todayRecord.checkIn && !todayRecord.checkOut;

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const isSunday = today.getDay() === 0;
  const isHoliday = holidays.some(h => h.date === todayStr);
  const isExtraDay = isSunday || isHoliday;

  // Timers
  useEffect(() => {
    if (!isCheckedIn || isOnBreak) return;
    const interval = setInterval(() => setTimer(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, [isCheckedIn, isOnBreak]);

  useEffect(() => {
    if (!isOnBreak) return;
    const interval = setInterval(() => setBreakTimer(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, [isOnBreak]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleCheckIn = () => {
    addCheckIn({
      employeeId: user!.id, date: todayStr, checkIn: new Date().toISOString(),
      checkOut: null, breakStart: null, breakEnd: null, totalWorkMinutes: 0, totalBreakMinutes: 0, isExtraDay,
    });
    setTimer(0);
    toast.success(isExtraDay ? 'Checked in on extra day!' : 'Checked in!');
  };

  const handleCheckOut = () => {
    if (!todayRecord) return;
    const now = new Date();
    const checkInTime = new Date(todayRecord.checkIn!);
    const totalMinutes = Math.floor((now.getTime() - checkInTime.getTime()) / 60000);
    updateCheckIn(todayRecord.id, { checkOut: now.toISOString(), totalWorkMinutes: totalMinutes - (todayRecord.totalBreakMinutes || 0) });
    setTimer(0);
    toast.success('Checked out!');
  };

  const handleBreakToggle = () => {
    if (!todayRecord) return;
    if (!isOnBreak) {
      updateCheckIn(todayRecord.id, { breakStart: new Date().toISOString() });
      setIsOnBreak(true); setBreakTimer(0);
      toast.info('Break started');
    } else {
      const breakMinutes = Math.floor(breakTimer / 60);
      updateCheckIn(todayRecord.id, { breakEnd: new Date().toISOString(), totalBreakMinutes: (todayRecord.totalBreakMinutes || 0) + breakMinutes });
      setIsOnBreak(false); setBreakTimer(0);
      toast.info('Break ended');
    }
  };

  // Add content work record
  const handleAddWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWork.jobId || !newWork.words) return;
    addWorkRecord({
      employeeId: user!.id, date: todayStr, workType: 'content', jobId: newWork.jobId,
      words: parseInt(newWork.words) || 0, result: newWork.result, remarks: newWork.remarks,
      leave: todayRecord ? 'Present' : 'Absent', month: currentMonth, year: currentYear,
    });
    setNewWork({ jobId: '', words: '', result: 'Submitted', remarks: 'Fresh' });
    toast.success('Work record added');
  };

  // Add software work record
  const handleAddSoftwareWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSoftwareWork.projectName || !newSoftwareWork.taskDescription || !newSoftwareWork.hoursWorked) return;
    addWorkRecord({
      employeeId: user!.id, date: todayStr, workType: 'software', jobId: '', words: 0,
      result: 'Submitted', remarks: 'Fresh',
      projectName: newSoftwareWork.projectName, taskDescription: newSoftwareWork.taskDescription,
      hoursWorked: parseFloat(newSoftwareWork.hoursWorked) || 0,
      leave: todayRecord ? 'Present' : 'Absent', month: currentMonth, year: currentYear,
    });
    setNewSoftwareWork({ projectName: '', taskDescription: '', hoursWorked: '' });
    toast.success('Software work record added');
  };

  // Leave & attendance calculations
  const leaveData = useMemo(() => {
    const empLeaves = leaves.filter(l => l.employeeId === user?.id);
    let casualBalance = 0;
    for (let m = 0; m <= currentMonth; m++) {
      casualBalance += 1;
      casualBalance -= empLeaves.filter(l => { const d = new Date(l.date); return d.getMonth() === m && d.getFullYear() === currentYear && l.type === 'casual'; }).length;
    }
    return { casualBalance: Math.max(0, casualBalance), nplCount: empLeaves.filter(l => l.type === 'npl').length };
  }, [leaves, user?.id, currentMonth, currentYear]);

  const attendanceSummary = useMemo(() => {
    const empCheckIns = checkIns.filter(c => c.employeeId === user?.id);
    const present = empCheckIns.filter(c => !c.isExtraDay).length;
    const extra = empCheckIns.filter(c => c.isExtraDay).length;
    let workingDays = 0;
    for (let d = 1; d <= Math.min(today.getDate(), new Date(currentYear, currentMonth + 1, 0).getDate()); d++) {
      const date = new Date(currentYear, currentMonth, d);
      const dateStr = date.toISOString().split('T')[0];
      if (date.getDay() !== 0 && !holidays.some(h => h.date === dateStr)) workingDays++;
    }
    const monthCheckIns = empCheckIns.filter(c => { const d = new Date(c.date); return d.getMonth() === currentMonth && d.getFullYear() === currentYear && !c.isExtraDay; }).length;
    return { presentDays: present, absentDays: Math.max(0, workingDays - monthCheckIns), extraDays: extra };
  }, [checkIns, user?.id, holidays, currentMonth, currentYear, today]);

  // Work records
  const myWorkRecords = useMemo(() =>
    workRecords.filter(r => r.employeeId === user?.id && r.month === currentMonth && r.year === currentYear).sort((a, b) => b.date.localeCompare(a.date)),
    [workRecords, user?.id, currentMonth, currentYear]
  );
  const myContentRecords = useMemo(() => myWorkRecords.filter(r => (r.workType || 'content') === 'content'), [myWorkRecords]);
  const mySoftwareRecords = useMemo(() => myWorkRecords.filter(r => r.workType === 'software'), [myWorkRecords]);
  const totalWords = useMemo(() => myContentRecords.reduce((s, r) => s + r.words, 0), [myContentRecords]);
  const totalSoftwareHours = useMemo(() => mySoftwareRecords.reduce((s, r) => s + (r.hoursWorked || 0), 0), [mySoftwareRecords]);

  // Word count chart
  const wordChartData = useMemo(() => {
    const data = [];
    for (let m = Math.max(0, currentMonth - 5); m <= currentMonth; m++) {
      const mWords = workRecords.filter(r => r.employeeId === user?.id && r.month === m && r.year === currentYear && (r.workType || 'content') === 'content').reduce((s, r) => s + r.words, 0);
      data.push({ month: new Date(currentYear, m).toLocaleString('default', { month: 'short' }), words: mWords });
    }
    return data;
  }, [workRecords, user?.id, currentMonth, currentYear]);

  // My assigned tasks
  const myTasks = tasks.filter(t => (t.assignedTo || []).includes(user?.id || '') && t.month === currentMonth && t.year === currentYear);
  const myNotes = notes.filter(n => n.targetEmployeeIds === 'all' || (Array.isArray(n.targetEmployeeIds) && n.targetEmployeeIds.includes(user?.id || '')));

  // Unseen notification counts
  const unseenTasks = Math.max(0, myTasks.length - seenCounts.tasks);
  const unseenNotices = Math.max(0, myNotes.length - seenCounts.notices);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    const updated = { ...seenCounts };
    if (tab === 'tasks') updated.tasks = myTasks.length;
    if (tab === 'notices') updated.notices = myNotes.length;
    if (updated.tasks !== seenCounts.tasks || updated.notices !== seenCounts.notices) {
      setSeenCounts(updated);
      localStorage.setItem(seenKey, JSON.stringify(updated));
    }
  };

  const handleAddBdmNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bdmNote.title || !bdmNote.content) return;
    addNote({ title: bdmNote.title, content: bdmNote.content, createdBy: user?.name || '', targetEmployeeIds: bdmNote.target === 'all' ? 'all' : [bdmNote.target] });
    setBdmNote({ title: '', content: '', target: 'all' });
    toast.success('Note published');
  };

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
              <Building2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-lg text-foreground">OfficeHub</span>
            {user?.role && <Badge variant="secondary" className="text-xs">{user.role}</Badge>}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">Hi, {user?.name}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-2"><LogOut className="h-4 w-4" />Logout</Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <h1 className="page-header">My Dashboard</h1>

        {/* Check-in */}
        <Card className="border-2 border-primary/20">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <p className="text-sm text-muted-foreground mb-1">
                  {todayStr} {isSunday && '(Sunday)'} {isHoliday && '(Holiday)'}
                  {isExtraDay && <Badge className="ml-2 bg-warning text-warning-foreground text-xs">Extra Day</Badge>}
                </p>
                <div className="text-5xl font-heading font-bold text-foreground tabular-nums">{formatTime(timer)}</div>
                {isOnBreak && <p className="text-sm text-warning mt-1">Break: {formatTime(breakTimer)}</p>}
              </div>
              <div className="flex gap-3">
                {!todayRecord ? (
                  <Button size="lg" onClick={handleCheckIn} className="gap-2 px-8"><LogInIcon className="h-5 w-5" />Check In</Button>
                ) : isCheckedIn ? (
                  <>
                    <Button size="lg" variant={isOnBreak ? 'destructive' : 'secondary'} onClick={handleBreakToggle} className="gap-2">
                      <Coffee className="h-5 w-5" />{isOnBreak ? 'End Break' : 'Break'}
                    </Button>
                    <Button size="lg" variant="destructive" onClick={handleCheckOut} className="gap-2" disabled={isOnBreak}>
                      <LogOutIcon className="h-5 w-5" />Check Out
                    </Button>
                  </>
                ) : (
                  <Badge variant="secondary" className="text-base px-4 py-2">Checked out for today ✓</Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className={`grid grid-cols-2 ${isDeveloper ? 'md:grid-cols-7' : 'md:grid-cols-6'} gap-4`}>
          <div className="stat-card"><p className="text-xs text-muted-foreground">Present</p><p className="text-2xl font-bold font-heading text-foreground">{attendanceSummary.presentDays}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">Absent</p><p className="text-2xl font-bold font-heading text-destructive">{attendanceSummary.absentDays}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">Extra Days</p><p className="text-2xl font-bold font-heading text-warning">{attendanceSummary.extraDays}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">CL Balance</p><p className="text-2xl font-bold font-heading text-success">{leaveData.casualBalance}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">NPL Days</p><p className="text-2xl font-bold font-heading text-destructive">{leaveData.nplCount}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">Words (Month)</p><p className="text-2xl font-bold font-heading text-primary">{totalWords.toLocaleString()}</p></div>
          {isDeveloper && <div className="stat-card"><p className="text-xs text-muted-foreground">Dev Hours</p><p className="text-2xl font-bold font-heading text-info">{totalSoftwareHours}</p></div>}
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="bg-muted flex-wrap">
            <TabsTrigger value="work" className="gap-1.5"><FileText className="h-4 w-4" />Work Records</TabsTrigger>
            {isDeveloper && <TabsTrigger value="software-work" className="gap-1.5"><Code className="h-4 w-4" />Software Work</TabsTrigger>}
            <TabsTrigger value="tasks" className="gap-1.5 relative">
              <ListTodo className="h-4 w-4" />Tasks
              {unseenTasks > 0 && <span className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1">{unseenTasks}</span>}
            </TabsTrigger>
            <TabsTrigger value="chart" className="gap-1.5"><BarChart3 className="h-4 w-4" />Performance</TabsTrigger>
            <TabsTrigger value="attendance" className="gap-1.5"><Clock className="h-4 w-4" />Attendance</TabsTrigger>
            <TabsTrigger value="notices" className="gap-1.5 relative">
              <Bell className="h-4 w-4" />Notices
              {unseenNotices > 0 && <span className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1">{unseenNotices}</span>}
            </TabsTrigger>
            {user?.role === 'BDM' && <TabsTrigger value="bdm-notes" className="gap-1.5"><Plus className="h-4 w-4" />Add Note</TabsTrigger>}
            <TabsTrigger value="files" className="gap-1.5"><FolderOpen className="h-4 w-4" />Files</TabsTrigger>
          </TabsList>

          {/* Content Work Records Tab */}
          <TabsContent value="work" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Add Content Work Entry</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={handleAddWork} className="grid sm:grid-cols-5 gap-3">
                  <div><Label className="text-xs">Job ID</Label><Input placeholder="JD000205-MG001" value={newWork.jobId} onChange={e => setNewWork(p => ({ ...p, jobId: e.target.value }))} required /></div>
                  <div><Label className="text-xs">Words</Label><Input type="number" placeholder="1500" value={newWork.words} onChange={e => setNewWork(p => ({ ...p, words: e.target.value }))} required /></div>
                  <div><Label className="text-xs">Result</Label>
                    <Select value={newWork.result} onValueChange={v => setNewWork(p => ({ ...p, result: v as WorkResult }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Submitted">Submitted</SelectItem>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="Revision">Revision</SelectItem>
                        <SelectItem value="Rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Remarks</Label>
                    <Select value={newWork.remarks} onValueChange={v => setNewWork(p => ({ ...p, remarks: v as WorkRemarks }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fresh">Fresh</SelectItem>
                        <SelectItem value="Revision">Revision</SelectItem>
                        <SelectItem value="Urgent">Urgent</SelectItem>
                        <SelectItem value="Rewrite">Rewrite</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end"><Button type="submit" className="w-full gap-1"><Plus className="h-4 w-4" />Add</Button></div>
                </form>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Content Work ({myContentRecords.length} jobs, {totalWords.toLocaleString()} words)</CardTitle></CardHeader>
              <CardContent>
                {myContentRecords.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No content work records this month.</p> : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Date</TableHead><TableHead>Job ID</TableHead><TableHead>Words</TableHead><TableHead>Result</TableHead><TableHead>Remarks</TableHead><TableHead>Leave</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {myContentRecords.map(r => (
                        <TableRow key={r.id}>
                          <TableCell className="text-sm">{r.date}</TableCell>
                          <TableCell className="font-medium text-sm">{r.jobId}</TableCell>
                          <TableCell className="font-bold text-sm">{r.words.toLocaleString()}</TableCell>
                          <TableCell><Badge variant="outline" className={r.result === 'Submitted' ? 'bg-accent/15 text-accent' : 'bg-warning/15 text-warning'}>{r.result}</Badge></TableCell>
                          <TableCell className="text-sm">{r.remarks}</TableCell>
                          <TableCell><Badge className={r.leave === 'Present' ? 'bg-success text-success-foreground' : 'bg-destructive text-destructive-foreground'}>{r.leave}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Software Work Tab (Developer only) */}
          {isDeveloper && (
            <TabsContent value="software-work" className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-base">Add Software Work Entry</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={handleAddSoftwareWork} className="grid sm:grid-cols-4 gap-3">
                    <div><Label className="text-xs">Project Name</Label><Input placeholder="Client Portal" value={newSoftwareWork.projectName} onChange={e => setNewSoftwareWork(p => ({ ...p, projectName: e.target.value }))} required /></div>
                    <div><Label className="text-xs">Task Description</Label><Input placeholder="Built login page" value={newSoftwareWork.taskDescription} onChange={e => setNewSoftwareWork(p => ({ ...p, taskDescription: e.target.value }))} required /></div>
                    <div><Label className="text-xs">Hours Worked</Label><Input type="number" step="0.5" placeholder="4" value={newSoftwareWork.hoursWorked} onChange={e => setNewSoftwareWork(p => ({ ...p, hoursWorked: e.target.value }))} required /></div>
                    <div className="flex items-end"><Button type="submit" className="w-full gap-1"><Plus className="h-4 w-4" />Add</Button></div>
                  </form>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Software Work ({mySoftwareRecords.length} entries, {totalSoftwareHours} hrs)</CardTitle></CardHeader>
                <CardContent>
                  {mySoftwareRecords.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No software work records this month.</p> : (
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>Date</TableHead><TableHead>Project</TableHead><TableHead>Task</TableHead><TableHead>Hours</TableHead><TableHead>Leave</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {mySoftwareRecords.map(r => (
                          <TableRow key={r.id}>
                            <TableCell className="text-sm">{r.date}</TableCell>
                            <TableCell className="font-medium text-sm">{r.projectName}</TableCell>
                            <TableCell className="text-sm">{r.taskDescription}</TableCell>
                            <TableCell className="font-bold text-sm">{r.hoursWorked}</TableCell>
                            <TableCell><Badge className={r.leave === 'Present' ? 'bg-success text-success-foreground' : 'bg-destructive text-destructive-foreground'}>{r.leave}</Badge></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Tasks Tab - assigned by admin */}
          <TabsContent value="tasks">
            <Card>
              <CardHeader><CardTitle className="text-base">Assigned Tasks ({myTasks.length})</CardTitle></CardHeader>
              <CardContent>
                {myTasks.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No tasks assigned this month.</p> : (
                  <div className="space-y-2">
                    {myTasks.map(t => (
                      <div key={t.id} className="flex items-center justify-between p-3 rounded-lg border bg-secondary/30">
                        <div>
                          <div className="flex items-center gap-2">
                            {t.jobId && <Badge variant="outline" className="font-mono text-xs">{t.jobId}</Badge>}
                            <p className="font-medium text-sm">{t.title}</p>
                          </div>
                          {t.description && <p className="text-xs text-muted-foreground mt-1">{t.description}</p>}
                        </div>
                        <Select value={t.status} onValueChange={v => updateTask(t.id, { status: v as any, completedAt: v === 'completed' ? new Date().toISOString() : null })}>
                          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="in-progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Chart Tab */}
          <TabsContent value="chart">
            <Card>
              <CardHeader><CardTitle className="text-base">Monthly Word Count</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={wordChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip />
                      <Bar dataKey="words" name="Words" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Attendance Tab */}
          <TabsContent value="attendance">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-base">Attendance Log</CardTitle></CardHeader>
                <CardContent>
                  {checkIns.filter(c => c.employeeId === user?.id).length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No records yet.</p> : (
                    <Table>
                      <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>In</TableHead><TableHead>Out</TableHead><TableHead>Work (min)</TableHead><TableHead>Extra</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {checkIns.filter(c => c.employeeId === user?.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15).map(c => (
                          <TableRow key={c.id}>
                            <TableCell className="text-sm">{c.date}</TableCell>
                            <TableCell className="text-sm">{c.checkIn ? new Date(c.checkIn).toLocaleTimeString() : '-'}</TableCell>
                            <TableCell className="text-sm">{c.checkOut ? new Date(c.checkOut).toLocaleTimeString() : '-'}</TableCell>
                            <TableCell className="text-sm">{c.totalWorkMinutes || '-'}</TableCell>
                            <TableCell>{c.isExtraDay && <Badge className="bg-warning text-warning-foreground text-xs">Extra</Badge>}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Holidays</CardTitle></CardHeader>
                <CardContent>
                  {holidays.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No holidays.</p> : (
                    <div className="space-y-2">
                      {holidays.sort((a, b) => a.date.localeCompare(b.date)).map(h => (
                        <div key={h.id} className="flex items-center justify-between p-2 rounded border">
                          <span className="text-sm font-medium">{h.name}</span>
                          <span className="text-xs text-muted-foreground">{h.date}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Notices Tab */}
          <TabsContent value="notices">
            <Card>
              <CardHeader><CardTitle className="text-base">Notices & Announcements</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {myNotes.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No notices.</p> : myNotes.map(n => (
                  <div key={n.id} className="p-4 rounded-lg border bg-secondary/30">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-medium text-sm">{n.title}</h4>
                      <span className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{n.content}</p>
                    <p className="text-xs text-muted-foreground mt-1">— {n.createdBy}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* BDM Notes Tab */}
          {user?.role === 'BDM' && (
            <TabsContent value="bdm-notes">
              <Card>
                <CardHeader><CardTitle className="text-base">Add Note for Employees</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={handleAddBdmNote} className="space-y-3">
                    <div><Label className="text-xs">Title</Label><Input placeholder="Note title" value={bdmNote.title} onChange={e => setBdmNote(p => ({ ...p, title: e.target.value }))} required /></div>
                    <div><Label className="text-xs">Content</Label><Textarea placeholder="Content" value={bdmNote.content} onChange={e => setBdmNote(p => ({ ...p, content: e.target.value }))} required /></div>
                    <div><Label className="text-xs">Target</Label>
                      <Select value={bdmNote.target} onValueChange={v => setBdmNote(p => ({ ...p, target: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Employees</SelectItem>
                          {employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit">Publish</Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Files Tab */}
          <TabsContent value="files">
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><FolderOpen className="h-4 w-4" />Shared Files ({sharedFiles.length})</CardTitle></CardHeader>
              <CardContent>
                {sharedFiles.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No files shared yet.</p> : (
                  <div className="space-y-2">
                    {sharedFiles.map(f => (
                      <div key={f.id} className="flex items-center justify-between p-3 rounded-lg border bg-secondary/30">
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-primary" />
                          <div>
                            <p className="font-medium text-sm">{f.name}</p>
                            <p className="text-xs text-muted-foreground">{(f.size / 1024).toFixed(1)} KB • Uploaded by {f.uploadedBy} • {new Date(f.uploadedAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => { const a = document.createElement('a'); a.href = f.data; a.download = f.name; a.click(); }} className="gap-1">
                          <Download className="h-4 w-4" />Download
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default EmployeeDashboard;