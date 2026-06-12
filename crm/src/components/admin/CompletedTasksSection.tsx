import { useState, useMemo } from 'react';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, CheckCircle2, Users, FileText, MessageSquare, ChevronDown, ChevronUp, Send } from 'lucide-react';
import { toast } from 'sonner';
import { JobFeedback } from '@/types';

const resultStyles = {
  excellent: 'bg-success/15 text-success border-success/30',
  good: 'bg-info/15 text-info border-info/30',
  'needs-improvement': 'bg-warning/15 text-warning border-warning/30',
  failed: 'bg-destructive/15 text-destructive border-destructive/30',
};

const CompletedTasksSection = () => {
  const { user } = useAuth();
  const { workRecords, employees, jobFeedbacks, addJobFeedback } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [feedbackForm, setFeedbackForm] = useState<{ jobId: string; message: string; result: JobFeedback['result'] } | null>(null);

  // Group work records by jobId
  const jobTimelines = useMemo(() => {
    const jobMap = new Map<string, {
      jobId: string;
      workEntries: typeof workRecords;
      allInvolvedIds: Set<string>;
      latestDate: string;
    }>();

    workRecords.forEach(wr => {
      const jid = wr.jobId || wr.id;
      if (!jobMap.has(jid)) {
        jobMap.set(jid, { jobId: jid, workEntries: [], allInvolvedIds: new Set(), latestDate: '' });
      }
      const entry = jobMap.get(jid)!;
      entry.workEntries.push(wr);
      entry.allInvolvedIds.add(wr.employeeId);
      if (wr.date > entry.latestDate) entry.latestDate = wr.date;
    });

    return Array.from(jobMap.values()).sort((a, b) => b.latestDate.localeCompare(a.latestDate));
  }, [workRecords]);

  // Filter
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return jobTimelines;
    const q = searchQuery.toLowerCase();
    return jobTimelines.filter(j =>
      j.jobId.toLowerCase().includes(q) ||
      j.workEntries.some(wr => wr.remarks?.toLowerCase().includes(q)) ||
      Array.from(j.allInvolvedIds).some(id => {
        const emp = employees.find(e => e.id === id);
        return emp?.name.toLowerCase().includes(q);
      })
    );
  }, [jobTimelines, searchQuery, employees]);

  const getEmployeeName = (id: string) => employees.find(e => e.id === id)?.name || 'Unknown';
  const getEmployeeRole = (id: string) => employees.find(e => e.id === id)?.role || 'Other';

  const handleSendFeedback = () => {
    if (!feedbackForm || !feedbackForm.message) {
      toast.error('Enter a feedback message');
      return;
    }
    addJobFeedback({
      jobId: feedbackForm.jobId,
      message: feedbackForm.message,
      result: feedbackForm.result,
      createdBy: user?.name || 'Admin',
    });
    toast.success('Feedback sent to all involved employees');
    setFeedbackForm(null);
  };

  const getFeedbacksForJob = (jobId: string) => jobFeedbacks.filter(f => f.jobId === jobId);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by Job ID, remarks, or employee name..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="flex-1"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-xs text-muted-foreground">Total Jobs</p>
          <p className="text-2xl font-bold font-heading text-success">{jobTimelines.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-muted-foreground">Total Work Entries</p>
          <p className="text-2xl font-bold font-heading text-primary">{workRecords.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-muted-foreground">People Involved</p>
          <p className="text-2xl font-bold font-heading text-info">
            {new Set(jobTimelines.flatMap(j => Array.from(j.allInvolvedIds))).size}
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No completed work found. Work entries added by employees will appear here.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(job => {
            const isExpanded = expandedJobId === job.jobId;
            const feedbacks = getFeedbacksForJob(job.jobId);
            const totalWords = job.workEntries.reduce((s, w) => s + (w.words || 0), 0);
            const totalHours = job.workEntries.reduce((s, w) => s + (w.hoursWorked || 0), 0);
            return (
              <Card key={job.jobId} className="overflow-hidden">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedJobId(isExpanded ? null : job.jobId)}
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-foreground">{job.jobId}</span>
                        <Badge variant="outline" className="text-xs">{job.workEntries.length} entries</Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users className="h-3 w-3" />{job.allInvolvedIds.size} involved
                        </span>
                        {totalWords > 0 && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <FileText className="h-3 w-3" />{totalWords.toLocaleString()} words
                          </span>
                        )}
                        {totalHours > 0 && (
                          <span className="text-xs text-muted-foreground">{totalHours}h dev</span>
                        )}
                        {feedbacks.length > 0 && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MessageSquare className="h-3 w-3" />{feedbacks.length} feedback(s)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{new Date(job.latestDate).toLocaleDateString()}</span>
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t bg-secondary/10 p-4 space-y-4">
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">All Involved People</h4>
                      <div className="flex flex-wrap gap-2">
                        {Array.from(job.allInvolvedIds).map(id => (
                          <Badge key={id} variant="outline" className="text-xs gap-1">
                            {getEmployeeName(id)}
                            <span className="text-muted-foreground">({getEmployeeRole(id)})</span>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Work Records ({job.workEntries.length})</h4>
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead>Date</TableHead><TableHead>Employee</TableHead><TableHead>Type</TableHead><TableHead>Words/Hours</TableHead><TableHead>Result</TableHead><TableHead>Remarks</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {job.workEntries.sort((a, b) => a.date.localeCompare(b.date)).map(wr => (
                            <TableRow key={wr.id}>
                              <TableCell className="text-sm">{wr.date}</TableCell>
                              <TableCell className="text-sm font-medium">{getEmployeeName(wr.employeeId)}</TableCell>
                              <TableCell><Badge variant="outline" className="text-xs">{wr.workType || 'content'}</Badge></TableCell>
                              <TableCell className="text-sm">
                                {wr.workType === 'software' ? `${wr.hoursWorked || 0}h` : `${(wr.words || 0).toLocaleString()} words`}
                              </TableCell>
                              <TableCell><Badge variant="outline" className="text-xs">{wr.result}</Badge></TableCell>
                              <TableCell className="text-sm">{wr.remarks}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {feedbacks.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Feedback History</h4>
                        <div className="space-y-2">
                          {feedbacks.map(f => (
                            <div key={f.id} className="p-3 rounded border bg-background">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className={resultStyles[f.result]}>{f.result}</Badge>
                                <span className="text-xs text-muted-foreground">by {f.createdBy} • {new Date(f.createdAt).toLocaleDateString()}</span>
                              </div>
                              <p className="text-sm">{f.message}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {feedbackForm?.jobId === job.jobId ? (
                      <div className="p-3 rounded border bg-background space-y-3">
                        <h4 className="text-sm font-semibold">Send Feedback to Involved Team</h4>
                        <div>
                          <Label className="text-xs">Result</Label>
                          <Select value={feedbackForm.result} onValueChange={v => setFeedbackForm(p => p ? { ...p, result: v as any } : p)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="excellent">Excellent</SelectItem>
                              <SelectItem value="good">Good</SelectItem>
                              <SelectItem value="needs-improvement">Needs Improvement</SelectItem>
                              <SelectItem value="failed">Failed</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs">Message</Label>
                          <Textarea
                            placeholder="Write feedback about this job..."
                            value={feedbackForm.message}
                            onChange={e => setFeedbackForm(p => p ? { ...p, message: e.target.value } : p)}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleSendFeedback} className="gap-1"><Send className="h-3 w-3" />Send</Button>
                          <Button size="sm" variant="ghost" onClick={() => setFeedbackForm(null)}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setFeedbackForm({ jobId: job.jobId, message: '', result: 'good' })} className="gap-1">
                        <MessageSquare className="h-3 w-3" />Send Feedback
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CompletedTasksSection;
