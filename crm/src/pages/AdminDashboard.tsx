import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Building2, Users, UserPlus, CalendarDays, MessageSquare, BarChart3, LogOut, Trash2, Copy, X, ListTodo, Eye, History, CheckCircle2, Upload, FileText, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Role, Employee } from '@/types';
import EmployeeDetailModal from '@/components/admin/EmployeeDetailModal';
import AdminTaskSection from '@/components/admin/AdminTaskSection';
import PerformanceSection from '@/components/admin/PerformanceSection';
import CompletedTasksSection from '@/components/admin/CompletedTasksSection';

const roleBadgeStyles: Record<Role, string> = {
  BDM: 'bg-info/15 text-info border-info/30',
  Writer: 'bg-accent/15 text-accent border-accent/30',
  Developer: 'bg-primary/15 text-primary border-primary/30',
  Other: 'bg-muted-foreground/15 text-muted-foreground border-muted-foreground/30',
};

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const { employees, holidays, notes, addEmployee, removeEmployee, addHoliday, removeHoliday, addNote, sharedFiles, addSharedFile, removeSharedFile } = useData();
  const navigate = useNavigate();

  const [newEmp, setNewEmp] = useState({ name: '', email: '', role: '' as Role | '' });
  const [newHoliday, setNewHoliday] = useState({ date: '', name: '' });
  const [newNote, setNewNote] = useState({ title: '', content: '', target: 'all' as string });
  const [lastCreatedPassword, setLastCreatedPassword] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmp.name || !newEmp.email || !newEmp.role) return;
    const emp = addEmployee({ name: newEmp.name, email: newEmp.email, role: newEmp.role as Role });
    setLastCreatedPassword(emp.password || '');
    setNewEmp({ name: '', email: '', role: '' });
    toast.success(`Employee ${emp.name} added! Password: ${emp.password}`);
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHoliday.date || !newHoliday.name) return;
    addHoliday(newHoliday);
    setNewHoliday({ date: '', name: '' });
    toast.success('Holiday added');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.title || !newNote.content) return;
    addNote({
      title: newNote.title,
      content: newNote.content,
      createdBy: user?.name || 'Admin',
      targetEmployeeIds: newNote.target === 'all' ? 'all' : [newNote.target],
    });
    setNewNote({ title: '', content: '', target: 'all' });
    toast.success('Note published');
  };

  const handleLogout = () => { logout(); navigate('/'); };

  const roleStats = [
    { label: 'BDM', count: employees.filter(e => e.role === 'BDM').length, color: 'hsl(200, 80%, 50%)' },
    { label: 'Writers', count: employees.filter(e => e.role === 'Writer').length, color: 'hsl(160, 60%, 45%)' },
    { label: 'Developers', count: employees.filter(e => e.role === 'Developer').length, color: 'hsl(220, 70%, 50%)' },
    { label: 'Other', count: employees.filter(e => e.role === 'Other').length, color: 'hsl(220, 10%, 46%)' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
              <Building2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-lg text-foreground">OfficeHub</span>
            <Badge variant="secondary" className="text-xs">Admin</Badge>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-2"><LogOut className="h-4 w-4" /> Logout</Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <h1 className="page-header">Dashboard</h1>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Total Employees</p>
            <p className="text-3xl font-bold font-heading text-foreground">{employees.length}</p>
          </div>
          {roleStats.map(s => (
            <div key={s.label} className="stat-card">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className="text-3xl font-bold font-heading" style={{ color: s.color }}>{s.count}</p>
            </div>
          ))}
        </div>

        <Tabs defaultValue="employees" className="space-y-4">
          <TabsList className="bg-muted">
            <TabsTrigger value="employees" className="gap-1.5"><UserPlus className="h-4 w-4" />Employees</TabsTrigger>
            <TabsTrigger value="tasks" className="gap-1.5"><ListTodo className="h-4 w-4" />Tasks</TabsTrigger>
            <TabsTrigger value="completed" className="gap-1.5"><CheckCircle2 className="h-4 w-4" />Completed Jobs</TabsTrigger>
            <TabsTrigger value="holidays" className="gap-1.5"><CalendarDays className="h-4 w-4" />Holidays</TabsTrigger>
            <TabsTrigger value="notes" className="gap-1.5"><MessageSquare className="h-4 w-4" />Notes</TabsTrigger>
            <TabsTrigger value="files" className="gap-1.5"><Upload className="h-4 w-4" />Files</TabsTrigger>
            <TabsTrigger value="performance" className="gap-1.5"><BarChart3 className="h-4 w-4" />Performance</TabsTrigger>
          </TabsList>

          {/* Employees Tab */}
          <TabsContent value="employees" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Add New Employee</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={handleAddEmployee} className="grid sm:grid-cols-4 gap-3">
                  <div><Label className="text-xs">Name</Label><Input placeholder="John Doe" value={newEmp.name} onChange={e => setNewEmp(p => ({ ...p, name: e.target.value }))} required /></div>
                  <div><Label className="text-xs">Email</Label><Input type="email" placeholder="john@office.com" value={newEmp.email} onChange={e => setNewEmp(p => ({ ...p, email: e.target.value }))} required /></div>
                  <div><Label className="text-xs">Role</Label>
                    <Select value={newEmp.role} onValueChange={v => setNewEmp(p => ({ ...p, role: v as Role }))}>
                      <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BDM">BDM</SelectItem>
                        <SelectItem value="Writer">Writer</SelectItem>
                        <SelectItem value="Developer">Developer</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end"><Button type="submit" className="w-full gap-1"><UserPlus className="h-4 w-4" />Add</Button></div>
                </form>
                {lastCreatedPassword && (
                  <div className="mt-3 p-3 rounded-lg bg-success/10 border border-success/30 text-sm flex items-center justify-between">
                    <span>Auto-generated password: <strong className="font-mono">{lastCreatedPassword}</strong></span>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText(lastCreatedPassword); toast.success('Copied!'); }}><Copy className="h-3 w-3" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => setLastCreatedPassword('')}><X className="h-3 w-3" /></Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" />All Employees ({employees.length})</CardTitle></CardHeader>
              <CardContent>
                {employees.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No employees added yet.</p>
                ) : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Joined</TableHead><TableHead className="text-right">Actions</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {employees.map(emp => (
                        <TableRow key={emp.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedEmployee(emp)}>
                          <TableCell className="font-medium">{emp.name}</TableCell>
                          <TableCell className="text-muted-foreground">{emp.email}</TableCell>
                          <TableCell><Badge variant="outline" className={roleBadgeStyles[emp.role]}>{emp.role}</Badge></TableCell>
                          <TableCell className="text-muted-foreground text-sm">{emp.joinDate}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-1 justify-end">
                              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedEmployee(emp); }} title="View Details"><Eye className="h-4 w-4 text-primary" /></Button>
                              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedEmployee(emp); }} title="Work History"><History className="h-4 w-4 text-info" /></Button>
                              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); removeEmployee(emp.id); toast.success('Employee removed'); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tasks Tab */}
          <TabsContent value="tasks">
            <AdminTaskSection />
          </TabsContent>

          {/* Completed Jobs Tab */}
          <TabsContent value="completed">
            <CompletedTasksSection />
          </TabsContent>

          {/* Holidays Tab */}
          <TabsContent value="holidays" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Add Holiday</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={handleAddHoliday} className="grid sm:grid-cols-3 gap-3">
                  <div><Label className="text-xs">Date</Label><Input type="date" value={newHoliday.date} onChange={e => setNewHoliday(p => ({ ...p, date: e.target.value }))} required /></div>
                  <div><Label className="text-xs">Holiday Name</Label><Input placeholder="Republic Day" value={newHoliday.name} onChange={e => setNewHoliday(p => ({ ...p, name: e.target.value }))} required /></div>
                  <div className="flex items-end"><Button type="submit" className="w-full">Add Holiday</Button></div>
                </form>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Holiday List</CardTitle></CardHeader>
              <CardContent>
                {holidays.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">No holidays added.</p> : (
                  <Table>
                    <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Name</TableHead><TableHead></TableHead></TableRow></TableHeader>
                    <TableBody>{holidays.map(h => (
                      <TableRow key={h.id}>
                        <TableCell>{h.date}</TableCell>
                        <TableCell className="font-medium">{h.name}</TableCell>
                        <TableCell><Button variant="ghost" size="sm" onClick={() => { removeHoliday(h.id); toast.success('Removed'); }}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                      </TableRow>
                    ))}</TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Publish Note / Announcement</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={handleAddNote} className="space-y-3">
                  <div><Label className="text-xs">Title</Label><Input placeholder="Important Update" value={newNote.title} onChange={e => setNewNote(p => ({ ...p, title: e.target.value }))} required /></div>
                  <div><Label className="text-xs">Content</Label><Textarea placeholder="Write your message..." value={newNote.content} onChange={e => setNewNote(p => ({ ...p, content: e.target.value }))} required /></div>
                  <div><Label className="text-xs">Target</Label>
                    <Select value={newNote.target} onValueChange={v => setNewNote(p => ({ ...p, target: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Employees</SelectItem>
                        {employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit">Publish Note</Button>
                </form>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Published Notes</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {notes.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">No notes published.</p> : notes.map(n => (
                  <div key={n.id} className="p-3 rounded-lg border bg-secondary/30">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-medium text-sm">{n.title}</h4>
                      <span className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{n.content}</p>
                    <Badge variant="outline" className="mt-2 text-xs">{n.targetEmployeeIds === 'all' ? 'All Employees' : 'Specific'}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Files Tab */}
          <TabsContent value="files" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Upload File for Employees</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.gif,.zip,.rar"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 5 * 1024 * 1024) { toast.error('File too large (max 5MB for localStorage)'); return; }
                      const reader = new FileReader();
                      reader.onload = () => {
                        addSharedFile({ name: file.name, size: file.size, type: file.type, data: reader.result as string, uploadedBy: user?.name || 'Admin' });
                        toast.success(`"${file.name}" uploaded`);
                      };
                      reader.readAsDataURL(file);
                      e.target.value = '';
                    }}
                    className="max-w-sm"
                  />
                  <p className="text-xs text-muted-foreground">Max 5MB per file (localStorage limit). Connect a database for larger files.</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4" />Shared Files ({sharedFiles.length})</CardTitle></CardHeader>
              <CardContent>
                {sharedFiles.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">No files uploaded yet.</p> : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>File Name</TableHead><TableHead>Size</TableHead><TableHead>Uploaded By</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Actions</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {sharedFiles.map(f => (
                        <TableRow key={f.id}>
                          <TableCell className="font-medium flex items-center gap-2"><FileText className="h-4 w-4 text-primary" />{f.name}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{(f.size / 1024).toFixed(1)} KB</TableCell>
                          <TableCell className="text-sm">{f.uploadedBy}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{new Date(f.uploadedAt).toLocaleDateString()}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-1 justify-end">
                              <Button variant="ghost" size="sm" onClick={() => { const a = document.createElement('a'); a.href = f.data; a.download = f.name; a.click(); }}><Download className="h-4 w-4 text-primary" /></Button>
                              <Button variant="ghost" size="sm" onClick={() => { removeSharedFile(f.id); toast.success('File removed'); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Performance Tab */}
          <TabsContent value="performance">
            <PerformanceSection />
          </TabsContent>
        </Tabs>
      </main>

      <EmployeeDetailModal
        employee={selectedEmployee}
        open={!!selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
      />
    </div>
  );
};

export default AdminDashboard;
