import { useMemo, useState } from 'react';
import { useData } from '@/contexts/DataContext';
import { Employee } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  employee: Employee | null;
  open: boolean;
  onClose: () => void;
}

const EmployeeDetailModal = ({ employee, open, onClose }: Props) => {
  const { checkIns, leaves, workRecords, holidays } = useData();

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const isDeveloper = employee?.role === 'Developer';

  const empCheckIns = useMemo(() =>
    employee ? checkIns.filter(c => c.employeeId === employee.id).sort((a, b) => b.date.localeCompare(a.date)) : [],
    [checkIns, employee]
  );

  const empWorkRecords = useMemo(() =>
    employee ? workRecords.filter(r => r.employeeId === employee.id && r.month === selectedMonth && r.year === selectedYear).sort((a, b) => b.date.localeCompare(a.date)) : [],
    [workRecords, employee, selectedMonth, selectedYear]
  );

  const contentRecords = useMemo(() => empWorkRecords.filter(r => (r.workType || 'content') === 'content'), [empWorkRecords]);
  const softwareRecords = useMemo(() => empWorkRecords.filter(r => r.workType === 'software'), [empWorkRecords]);
  const totalWords = useMemo(() => contentRecords.reduce((s, r) => s + r.words, 0), [contentRecords]);
  const totalSoftwareHours = useMemo(() => softwareRecords.reduce((s, r) => s + (r.hoursWorked || 0), 0), [softwareRecords]);

  const attendanceSummary = useMemo(() => {
    if (!employee) return { present: 0, absent: 0, extra: 0 };
    const monthCheckins = empCheckIns.filter(c => {
      const d = new Date(c.date);
      return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
    });
    const present = monthCheckins.filter(c => !c.isExtraDay).length;
    const extra = monthCheckins.filter(c => c.isExtraDay).length;
    let workingDays = 0;
    const lastDay = selectedMonth === currentMonth && selectedYear === currentYear
      ? Math.min(today.getDate(), new Date(selectedYear, selectedMonth + 1, 0).getDate())
      : new Date(selectedYear, selectedMonth + 1, 0).getDate();
    for (let d = 1; d <= lastDay; d++) {
      const date = new Date(selectedYear, selectedMonth, d);
      const dateStr = date.toISOString().split('T')[0];
      if (date.getDay() !== 0 && !holidays.some(h => h.date === dateStr)) workingDays++;
    }
    return { present, absent: Math.max(0, workingDays - present), extra };
  }, [empCheckIns, employee, holidays, selectedMonth, selectedYear, today, currentMonth, currentYear]);

  const leaveData = useMemo(() => {
    if (!employee) return { casual: 0, npl: 0 };
    const empLeaves = leaves.filter(l => l.employeeId === employee.id);
    return {
      casual: empLeaves.filter(l => l.type === 'casual').length,
      npl: empLeaves.filter(l => l.type === 'npl').length,
    };
  }, [leaves, employee]);

  // Monthly word count chart (last 6 months)
  const wordChartData = useMemo(() => {
    if (!employee) return [];
    const data = [];
    for (let m = Math.max(0, currentMonth - 5); m <= currentMonth; m++) {
      const monthWords = workRecords
        .filter(r => r.employeeId === employee.id && r.month === m && r.year === currentYear && (r.workType || 'content') === 'content')
        .reduce((s, r) => s + r.words, 0);
      data.push({
        month: new Date(currentYear, m).toLocaleString('default', { month: 'short' }),
        words: monthWords,
      });
    }
    return data;
  }, [workRecords, employee, currentMonth, currentYear]);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  if (!employee) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {employee.name}
            <Badge variant="outline">{employee.role}</Badge>
          </DialogTitle>
        </DialogHeader>

        {/* Month/Year selector */}
        <div className="flex items-center gap-3">
          <Select value={String(selectedMonth)} onValueChange={v => setSelectedMonth(Number(v))}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              {months.map((m, i) => <SelectItem key={i} value={String(i)}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[currentYear - 1, currentYear, currentYear + 1].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Stats */}
        <div className={`grid grid-cols-2 ${isDeveloper ? 'md:grid-cols-6' : 'md:grid-cols-5'} gap-3`}>
          <div className="stat-card"><p className="text-xs text-muted-foreground">Present</p><p className="text-xl font-bold font-heading text-foreground">{attendanceSummary.present}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">Absent</p><p className="text-xl font-bold font-heading text-destructive">{attendanceSummary.absent}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">Extra Days</p><p className="text-xl font-bold font-heading text-warning">{attendanceSummary.extra}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">NPL Days</p><p className="text-xl font-bold font-heading text-destructive">{leaveData.npl}</p></div>
          <div className="stat-card"><p className="text-xs text-muted-foreground">Words</p><p className="text-xl font-bold font-heading text-primary">{totalWords.toLocaleString()}</p></div>
          {isDeveloper && <div className="stat-card"><p className="text-xs text-muted-foreground">Dev Hours</p><p className="text-xl font-bold font-heading text-info">{totalSoftwareHours}</p></div>}
        </div>

        <Tabs defaultValue="work" className="space-y-3">
          <TabsList className="bg-muted">
            <TabsTrigger value="work">Content Work</TabsTrigger>
            {isDeveloper && <TabsTrigger value="software">Software Work</TabsTrigger>}
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="chart">Word Trend</TabsTrigger>
          </TabsList>

          <TabsContent value="work">
            <Card>
              <CardHeader><CardTitle className="text-base">Content Work Records ({contentRecords.length} entries, {totalWords.toLocaleString()} words)</CardTitle></CardHeader>
              <CardContent>
                {contentRecords.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No content work records for this period.</p> : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Date</TableHead><TableHead>Job ID</TableHead><TableHead>Words</TableHead><TableHead>Result</TableHead><TableHead>Remarks</TableHead><TableHead>Leave</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {contentRecords.map(r => (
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

          {isDeveloper && (
            <TabsContent value="software">
              <Card>
                <CardHeader><CardTitle className="text-base">Software Work Records ({softwareRecords.length} entries, {totalSoftwareHours} hrs)</CardTitle></CardHeader>
                <CardContent>
                  {softwareRecords.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No software work records for this period.</p> : (
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>Date</TableHead><TableHead>Project</TableHead><TableHead>Task</TableHead><TableHead>Hours</TableHead><TableHead>Leave</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {softwareRecords.map(r => (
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

          <TabsContent value="attendance">
            <Card>
              <CardHeader><CardTitle className="text-base">Attendance Log</CardTitle></CardHeader>
              <CardContent>
                {empCheckIns.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No records.</p> : (
                  <Table>
                    <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>In</TableHead><TableHead>Out</TableHead><TableHead>Work (min)</TableHead><TableHead>Extra</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {empCheckIns.slice(0, 20).map(c => (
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
          </TabsContent>

          <TabsContent value="chart">
            <Card>
              <CardHeader><CardTitle className="text-base">Monthly Word Count Trend</CardTitle></CardHeader>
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
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default EmployeeDetailModal;