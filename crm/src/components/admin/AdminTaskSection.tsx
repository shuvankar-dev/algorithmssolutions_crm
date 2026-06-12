import { useState } from 'react';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const AdminTaskSection = () => {
  const { user } = useAuth();
  const { employees, tasks, addTask, updateTask, removeTask } = useData();

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const [newTask, setNewTask] = useState({ jobId: '', title: '', description: '', assignedTo: [] as string[] });

  const monthTasks = tasks.filter(t => t.month === currentMonth && t.year === currentYear);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.jobId || !newTask.title || newTask.assignedTo.length === 0) {
      toast.error('Enter Job ID, title and select at least one employee');
      return;
    }
    addTask({
      jobId: newTask.jobId,
      title: newTask.title,
      description: newTask.description,
      assignedTo: newTask.assignedTo,
      createdBy: user?.id || 'admin',
      status: 'pending',
      month: currentMonth,
      year: currentYear,
    });
    setNewTask({ jobId: '', title: '', description: '', assignedTo: [] });
    toast.success('Task assigned');
  };

  const toggleAssignee = (empId: string) => {
    setNewTask(p => ({
      ...p,
      assignedTo: p.assignedTo.includes(empId)
        ? p.assignedTo.filter(id => id !== empId)
        : [...p.assignedTo, empId],
    }));
  };

  const getEmployeeNames = (ids: string[] | undefined) =>
    (ids || []).map(id => employees.find(e => e.id === id)?.name || 'Unknown').join(', ');

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">Assign New Task</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleAddTask} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div><Label className="text-xs">Job ID (Client ID)</Label><Input placeholder="e.g. SAN0001" value={newTask.jobId} onChange={e => setNewTask(p => ({ ...p, jobId: e.target.value }))} required /></div>
              <div><Label className="text-xs">Task Title</Label><Input placeholder="e.g. Complete chapter 1" value={newTask.title} onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))} required /></div>
            </div>
            <div>
              <Label className="text-xs">Description</Label><Textarea placeholder="Details about the task..." className="h-9" value={newTask.description} onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs mb-2 block">Assign To (select employees)</Label>
              <div className="flex flex-wrap gap-3">
                {employees.map(emp => (
                  <label key={emp.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox checked={newTask.assignedTo.includes(emp.id)} onCheckedChange={() => toggleAssignee(emp.id)} />
                    {emp.name} <Badge variant="outline" className="text-xs">{emp.role}</Badge>
                  </label>
                ))}
              </div>
              {employees.length === 0 && <p className="text-sm text-muted-foreground">Add employees first.</p>}
            </div>
            <Button type="submit" className="gap-1"><Plus className="h-4 w-4" />Assign Task</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">This Month's Tasks ({monthTasks.length})</CardTitle></CardHeader>
        <CardContent>
          {monthTasks.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">No tasks assigned this month.</p> : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Job ID</TableHead><TableHead>Task</TableHead><TableHead>Assigned To</TableHead><TableHead>Status</TableHead><TableHead></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {monthTasks.map(t => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-sm font-bold">{t.jobId || '—'}</TableCell>
                    <TableCell>
                      <p className="font-medium text-sm">{t.title}</p>
                      {t.description && <p className="text-xs text-muted-foreground">{t.description}</p>}
                    </TableCell>
                    <TableCell className="text-sm">{getEmployeeNames(t.assignedTo)}</TableCell>
                    <TableCell>
                      <Select value={t.status} onValueChange={v => updateTask(t.id, { status: v as any, completedAt: v === 'completed' ? new Date().toISOString() : null })}>
                        <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="in-progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => { removeTask(t.id); toast.success('Task removed'); }}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminTaskSection;
