import { useMemo } from 'react';
import { useData } from '@/contexts/DataContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Role } from '@/types';

const roleBadgeStyles: Record<Role, string> = {
  BDM: 'bg-info/15 text-info border-info/30',
  Writer: 'bg-accent/15 text-accent border-accent/30',
  Developer: 'bg-primary/15 text-primary border-primary/30',
  Other: 'bg-muted-foreground/15 text-muted-foreground border-muted-foreground/30',
};

const PerformanceSection = () => {
  const { employees, workRecords, leaves } = useData();

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const performanceData = useMemo(() => {
    return employees.map(emp => {
      const monthWords = workRecords
        .filter(r => r.employeeId === emp.id && r.month === currentMonth && r.year === currentYear)
        .reduce((s, r) => s + r.words, 0);
      const totalWords = workRecords
        .filter(r => r.employeeId === emp.id)
        .reduce((s, r) => s + r.words, 0);
      const nplDays = leaves.filter(l => l.employeeId === emp.id && l.type === 'npl').length;
      const jobCount = workRecords.filter(r => r.employeeId === emp.id && r.month === currentMonth && r.year === currentYear).length;
      return { name: emp.name, role: emp.role, monthWords, totalWords, nplDays, jobCount };
    });
  }, [employees, workRecords, leaves, currentMonth, currentYear]);

  const chartData = useMemo(() =>
    performanceData.map(p => ({ name: p.name, words: p.monthWords, npl: p.nplDays })),
    [performanceData]
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">Monthly Words by Employee</CardTitle></CardHeader>
        <CardContent>
          {employees.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">Add employees to see performance.</p> : (
            <>
              <div className="h-64 mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                    <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                    <Tooltip />
                    <Bar dataKey="words" name="Words This Month" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="npl" name="NPL Days" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Jobs Done</TableHead><TableHead>Words (Month)</TableHead><TableHead>Words (Total)</TableHead><TableHead>NPL Days</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {performanceData.map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell><Badge variant="outline" className={roleBadgeStyles[p.role]}>{p.role}</Badge></TableCell>
                      <TableCell>{p.jobCount}</TableCell>
                      <TableCell className="font-bold">{p.monthWords.toLocaleString()}</TableCell>
                      <TableCell className="text-muted-foreground">{p.totalWords.toLocaleString()}</TableCell>
                      <TableCell className={p.nplDays > 0 ? 'text-destructive font-medium' : ''}>{p.nplDays}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PerformanceSection;
