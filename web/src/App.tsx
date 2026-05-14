import { ApolloClient, gql, HttpLink, InMemoryCache } from '@apollo/client';
import { ApolloProvider, useMutation, useQuery } from '@apollo/client/react';
import { Plus, Download, CheckCircle2, XCircle, Trash2, GripVertical } from 'lucide-react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from './components/ui/badge';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './components/ui/card';
import { Form, FormControl, FormItem, FormLabel } from './components/ui/form';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Progress } from './components/ui/progress';
import { RadioGroup, RadioGroupItem } from './components/ui/radio-group';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './components/ui/table';

type User = { id: string; email: string; name: string; role: string };
type Question = { id?: string; text: string; options: string[]; correctOption?: number; points: number; order: number };
type Quiz = { id: string; title: string; description?: string; timeLimitSeconds: number; questions: Question[] };
type Answer = { questionId: string; selectedOption: number };
type Breakdown = { questionId: string; questionText: string; options: string[]; selectedOption: number; correctOption: number; isCorrect: boolean; points: number; earnedPoints: number };
type Attempt = { id: string; user: User; quiz: Quiz; quizId: string; startedAt: string; deadlineAt: string; submittedAt?: string | null; partialAnswers: Answer[]; breakdown: Breakdown[]; score: number; maxScore: number; percentage: number; category: string; disconnects: number; status: string };

const ME = gql`query Me { me { id email name role } }`;
const LOGIN = gql`mutation Login($input: LoginInput!) { login(input: $input) { id email name role } }`;
const REGISTER = gql`mutation Register($input: RegisterInput!) { register(input: $input) { id email name role } }`;
const LOGOUT = gql`mutation Logout { logout }`;
const QUIZZES = gql`query Quizzes { quizzes { id title description timeLimitSeconds questions { id text options points order } } myAttempts { id quizId score maxScore percentage category submittedAt startedAt status } }`;
const QUIZ = gql`query Quiz($id: ID!) { quiz(id: $id) { id title description timeLimitSeconds questions { id text options points order } } myAttempts { id quizId score maxScore percentage category submittedAt startedAt status } activeAttempt(quizId: $id) { id deadlineAt partialAnswers { questionId selectedOption } status } }`;
const QUIZ_FOR_EDIT = gql`query QuizForEdit($id: ID!) { quizForEdit(id: $id) { id title description timeLimitSeconds questions { id text options correctOption points order } } }`;
const ATTEMPT = gql`query Attempt($id: ID!) { attempt(id: $id) { id user { id name email role } quiz { id title description questions { id text options points order } } quizId startedAt deadlineAt submittedAt partialAnswers { questionId selectedOption } breakdown { questionId questionText options selectedOption correctOption isCorrect points earnedPoints } score maxScore percentage category disconnects status } }`;
const HISTORY = gql`query History { myAttempts { id quizId quiz { id title } startedAt submittedAt score maxScore percentage category status } }`;
const CREATE_QUIZ = gql`mutation CreateQuiz($input: CreateQuizInput!) { createQuiz(input: $input) { id } }`;
const UPDATE_QUIZ = gql`mutation UpdateQuiz($id: ID!, $input: UpdateQuizInput!) { updateQuiz(id: $id, input: $input) { id } }`;
const START = gql`mutation StartAttempt($quizId: ID!) { startAttempt(quizId: $quizId) { id deadlineAt partialAnswers { questionId selectedOption } } }`;
const RESUME = gql`mutation ResumeAttempt($attemptId: ID!) { resumeAttempt(attemptId: $attemptId) { id deadlineAt partialAnswers { questionId selectedOption } } }`;
const SAVE = gql`mutation SaveProgress($attemptId: ID!, $answers: [AnswerInput!]!) { saveProgress(attemptId: $attemptId, answers: $answers) { id } }`;
const SUBMIT = gql`mutation SubmitAttempt($input: SubmitAttemptInput!) { submitAttempt(input: $input) { id } }`;
const ACTIVE = gql`query Active($quizId: ID!) { activeAttempt(quizId: $quizId) { id deadlineAt partialAnswers { questionId selectedOption } status } quiz(id: $quizId) { id title description timeLimitSeconds questions { id text options points order } } }`;

const client = new ApolloClient({
  link: new HttpLink({ uri: '/graphql', credentials: 'include' }),
  cache: new InMemoryCache(),
});

const AuthContext = createContext<{ user?: User; loading: boolean; refetch: () => void }>({ loading: true, refetch: () => {} });
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data, loading, refetch } = useQuery<any>(ME, { errorPolicy: 'ignore' });
  return <AuthContext.Provider value={{ user: data?.me, loading, refetch }}>{children}</AuthContext.Provider>;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="p-8">Loading...</main>;
  return user ? children : <Navigate to="/login" replace />;
}

function Navbar() {
  const { user, refetch } = useAuth();
  const [logout] = useMutation<any>(LOGOUT);
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/quizzes" className="text-lg font-semibold">Quiz App</Link>
        <nav className="flex items-center gap-2">
          <Button asChild variant="ghost"><Link to="/quizzes">Quizzes</Link></Button>
          <Button asChild variant="ghost"><Link to="/history">History</Link></Button>
          <span className="hidden text-sm text-muted-foreground sm:inline">{user.name}</span>
          <Button variant="outline" onClick={async () => { await logout(); await client.resetStore(); refetch(); navigate('/login'); }}>Logout</Button>
        </nav>
      </div>
    </header>
  );
}

function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ email: '', name: '', password: '' });
  const [login, loginState] = useMutation<any>(LOGIN);
  const [register, registerState] = useMutation<any>(REGISTER);
  const { refetch } = useAuth();
  const navigate = useNavigate();
  const error = loginState.error ?? registerState.error;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = mode === 'login' ? { email: form.email, password: form.password } : form;
    await (mode === 'login' ? login : register)({ variables: { input } });
    await refetch();
    navigate('/quizzes');
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>{mode === 'login' ? 'Login' : 'Create account'}</CardTitle>
          <CardDescription>Use your account to manage and take quizzes.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form>
            <form onSubmit={submit} className="space-y-4">
              {mode === 'register' && <Field label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} />}
              <Field label="Email" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
              <Field label="Password" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
              {error && <p className="text-sm text-destructive">{error.message}</p>}
              <Button className="w-full" disabled={loginState.loading || registerState.loading}>{mode === 'login' ? 'Login' : 'Register'}</Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter>
          <Button variant="link" className="px-0" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Login'}
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}

function QuizzesPage() {
  const { data, loading } = useQuery<any>(QUIZZES);
  const attempts: Attempt[] = data?.myAttempts ?? [];
  if (loading) return <Page><p>Loading quizzes...</p></Page>;
  return (
    <Page title="Quizzes" action={<Button asChild><Link to="/quizzes/new"><Plus className="h-4 w-4" />New quiz</Link></Button>}>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.quizzes.map((quiz: Quiz) => {
          const best = attempts.filter((a) => a.quizId === quiz.id && a.status !== 'in_progress').sort((a, b) => b.percentage - a.percentage)[0];
          return (
            <Card key={quiz.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle>{quiz.title}</CardTitle>
                  {best && <Badge>{best.percentage}% best</Badge>}
                </div>
                <CardDescription>{quiz.description}</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {quiz.questions.length} questions · {Math.round(quiz.timeLimitSeconds / 60)} minutes
              </CardContent>
              <CardFooter className="gap-2">
                <Button asChild><Link to={`/quizzes/${quiz.id}`}>Attempt</Link></Button>
                <Button asChild variant="outline"><Link to={`/quizzes/${quiz.id}/edit`}>Edit</Link></Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </Page>
  );
}

function QuizDetailPage() {
  const { id = '' } = useParams();
  const { data, loading, refetch } = useQuery<any>(QUIZ, { variables: { id } });
  const [start] = useMutation<any>(START);
  const [resume] = useMutation<any>(RESUME);
  const navigate = useNavigate();
  if (loading) return <Page><p>Loading quiz...</p></Page>;
  const quiz: Quiz = data.quiz;
  const attempts: Attempt[] = (data.myAttempts ?? []).filter((a: Attempt) => a.quizId === id && a.status !== 'in_progress');
  async function begin() {
    const res = await start({ variables: { quizId: id } });
    localStorage.setItem(`attempt:${id}`, res.data.startAttempt.id);
    navigate(`/quizzes/${id}/attempt`);
  }
  async function resumeActive() {
    const res = await resume({ variables: { attemptId: data.activeAttempt.id } });
    localStorage.setItem(`attempt:${id}`, res.data.resumeAttempt.id);
    await refetch();
    navigate(`/quizzes/${id}/attempt`);
  }
  return (
    <Page title={quiz.title}>
      {data.activeAttempt && <Card className="mb-4 border-primary"><CardContent className="flex items-center justify-between p-4"><span>Attempt in progress</span><Button onClick={resumeActive}>Resume</Button></CardContent></Card>}
      <Card>
        <CardHeader><CardDescription>{quiz.description}</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <p>{quiz.questions.length} questions · {Math.round(quiz.timeLimitSeconds / 60)} minutes</p>
          <div className="flex flex-wrap gap-2">{attempts.map((a) => <Badge key={a.id} variant="secondary">{new Date(a.submittedAt ?? a.startedAt).toLocaleDateString()} · {a.score}/{a.maxScore}</Badge>)}</div>
        </CardContent>
        <CardFooter><Button onClick={begin}>Start Quiz</Button></CardFooter>
      </Card>
    </Page>
  );
}

function QuizFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { data } = useQuery<any>(QUIZ_FOR_EDIT, { variables: { id }, skip: !isEdit });
  const [createQuiz] = useMutation<any>(CREATE_QUIZ);
  const [updateQuiz] = useMutation<any>(UPDATE_QUIZ);
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState({ title: '', description: '', timeLimitSeconds: 3600, questions: [blankQuestion(0)] });
  const [draggedQuestion, setDraggedQuestion] = useState<number | null>(null);
  useEffect(() => {
    if (data?.quizForEdit) setQuiz({ title: data.quizForEdit.title, description: data.quizForEdit.description ?? '', timeLimitSeconds: data.quizForEdit.timeLimitSeconds, questions: data.quizForEdit.questions.map((q: Question, i: number) => ({ ...q, order: i })) });
  }, [data]);
  function updateQuestion(index: number, next: Partial<Question>) {
    setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i === index ? { ...q, ...next } : q) });
  }
  function move(index: number, dir: -1 | 1) {
    const items = [...quiz.questions];
    const [item] = items.splice(index, 1);
    items.splice(index + dir, 0, item);
    setQuiz({ ...quiz, questions: items.map((q, order) => ({ ...q, order })) });
  }
  function reorder(from: number, to: number) {
    if (from === to || from < 0 || to < 0) return;
    const items = [...quiz.questions];
    const [item] = items.splice(from, 1);
    items.splice(to, 0, item);
    setQuiz({ ...quiz, questions: items.map((q, order) => ({ ...q, order })) });
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const input = { ...quiz, questions: quiz.questions.map((q, order) => ({ ...q, order, correctOption: q.correctOption ?? 0, options: q.options.slice(0, 4) })) };
    if (isEdit) await updateQuiz({ variables: { id, input } });
    else await createQuiz({ variables: { input } });
    navigate('/quizzes');
  }
  return (
    <Page title={isEdit ? 'Edit quiz' : 'New quiz'}>
      <form onSubmit={save} className="space-y-4">
        <Card><CardContent className="grid gap-4 p-6 md:grid-cols-3">
          <Field label="Title" value={quiz.title} onChange={(title) => setQuiz({ ...quiz, title })} />
          <Field label="Description" value={quiz.description} onChange={(description) => setQuiz({ ...quiz, description })} />
          <Field label="Time limit (seconds)" type="number" value={quiz.timeLimitSeconds} onChange={(v) => setQuiz({ ...quiz, timeLimitSeconds: Number(v) })} />
        </CardContent></Card>
        {quiz.questions.map((q, index) => (
          <Card
            key={index}
            className={draggedQuestion === index ? 'border-primary bg-muted/40' : undefined}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              if (draggedQuestion != null) reorder(draggedQuestion, index);
              setDraggedQuestion(null);
            }}
          >
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <button
                  type="button"
                  draggable
                  className="inline-flex h-10 w-10 cursor-grab items-center justify-center rounded-md border bg-background active:cursor-grabbing"
                  onDragStart={(event) => {
                    setDraggedQuestion(index);
                    event.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragEnd={() => setDraggedQuestion(null)}
                  aria-label={`Drag question ${index + 1}`}
                >
                  <GripVertical className="h-5 w-5" />
                </button>
                Question {index + 1}
              </CardTitle>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" disabled={index === 0} onClick={() => move(index, -1)}>Up</Button>
                <Button type="button" variant="outline" size="sm" disabled={index === quiz.questions.length - 1} onClick={() => move(index, 1)}>Down</Button>
                <Button type="button" variant="destructive" size="icon" className="h-10 w-10" onClick={() => setQuiz({ ...quiz, questions: quiz.questions.filter((_, i) => i !== index) })}><Trash2 className="h-5 w-5" /></Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Text" value={q.text} onChange={(text) => updateQuestion(index, { text })} />
              <div className="grid gap-3 md:grid-cols-2">{q.options.map((opt, optIndex) => <Field key={optIndex} label={`Option ${optIndex + 1}`} value={opt} onChange={(value) => updateQuestion(index, { options: q.options.map((o, i) => i === optIndex ? value : o) })} />)}</div>
              <div className="grid gap-4 md:grid-cols-[1fr_180px]">
                <FormItem>
                  <FormLabel>Correct option</FormLabel>
                  <RadioGroup
                    className="grid gap-2 md:grid-cols-4"
                    value={String(q.correctOption ?? 0)}
                    onValueChange={(value) => updateQuestion(index, { correctOption: Number(value) })}
                  >
                    {q.options.map((option, optIndex) => (
                      <Label key={optIndex} className="flex min-h-10 items-center gap-2 rounded-md border p-3">
                        <RadioGroupItem value={String(optIndex)} />
                        <span className="truncate">{option || `Option ${optIndex + 1}`}</span>
                      </Label>
                    ))}
                  </RadioGroup>
                </FormItem>
                <Field label="Points" type="number" value={q.points} onChange={(value) => updateQuestion(index, { points: Number(value) })} />
              </div>
            </CardContent>
          </Card>
        ))}
        <div className="flex gap-2"><Button type="button" variant="outline" onClick={() => setQuiz({ ...quiz, questions: [...quiz.questions, blankQuestion(quiz.questions.length)] })}>Add question</Button><Button>{isEdit ? 'Save changes' : 'Create quiz'}</Button></div>
      </form>
    </Page>
  );
}

function AttemptPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const { data, loading } = useQuery<any>(ACTIVE, { variables: { quizId: id }, pollInterval: 0 });
  const [resume] = useMutation<any>(RESUME);
  const [saveProgress] = useMutation<any>(SAVE);
  const [submitAttempt] = useMutation<any>(SUBMIT);
  const [now, setNow] = useState(Date.now());
  const attempt = data?.activeAttempt;
  const quiz: Quiz | undefined = data?.quiz;
  useEffect(() => {
    const localId = localStorage.getItem(`attempt:${id}`);
    if (attempt?.id && localId === attempt.id) {
      resume({ variables: { attemptId: attempt.id } }).catch(() => {});
      setAnswers(Object.fromEntries((attempt.partialAnswers ?? []).map((a: Answer) => [a.questionId, a.selectedOption])));
    } else if (!loading && !attempt) navigate(`/quizzes/${id}`);
  }, [attempt?.id, loading]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const answerList = useMemo(() => Object.entries(answers).map(([questionId, selectedOption]) => ({ questionId, selectedOption })), [answers]);
  useEffect(() => {
    if (!attempt?.id) return;
    const autosave = setInterval(() => saveProgress({ variables: { attemptId: attempt.id, answers: answerList } }), 30000);
    return () => clearInterval(autosave);
  }, [attempt?.id, answerList]);
  async function submit() {
    if (!attempt || !quiz) return;
    const res = await submitAttempt({ variables: { input: { attemptId: attempt.id, quizId: quiz.id, answers: answerList } } });
    localStorage.removeItem(`attempt:${id}`);
    navigate(`/attempts/${res.data.submitAttempt.id}`);
  }
  const remaining = attempt ? Math.max(0, new Date(attempt.deadlineAt).getTime() - now) : 0;
  useEffect(() => { if (attempt && remaining === 0) submit(); }, [remaining, attempt?.id]);
  if (loading || !quiz || !attempt) return <Page><p>Loading attempt...</p></Page>;
  const percentDone = (Object.keys(answers).length / quiz.questions.length) * 100;
  return (
    <Page title={quiz.title} action={<Badge>{formatDuration(remaining)} left</Badge>}>
      <Progress value={percentDone} className="mb-4" />
      <div className="space-y-4">
        {quiz.questions.map((q, index) => (
          <Card key={q.id}>
            <CardHeader><CardTitle className="text-base">{index + 1}. {q.text}</CardTitle></CardHeader>
            <CardContent>
              <RadioGroup value={answers[q.id!] != null ? String(answers[q.id!]) : undefined} onValueChange={(v) => setAnswers({ ...answers, [q.id!]: Number(v) })}>
                {q.options.map((option, optIndex) => <Label key={optIndex} className="flex items-center gap-2 rounded-md border p-3"><RadioGroupItem value={String(optIndex)} />{option}</Label>)}
              </RadioGroup>
            </CardContent>
          </Card>
        ))}
      </div>
      <Button className="mt-4" onClick={submit}>Submit</Button>
    </Page>
  );
}

function ResultPage() {
  const { id = '' } = useParams();
  const { data, loading } = useQuery<any>(ATTEMPT, { variables: { id } });
  if (loading) return <Page><p>Loading result...</p></Page>;
  const attempt: Attempt = data.attempt;
  const chart = attempt.breakdown.map((b, index) => ({ name: `Q${index + 1}`, earned: b.earnedPoints, possible: b.points }));
  async function download() {
    const res = await fetch(`/report/${id}/pdf`, { credentials: 'include' });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'report.pdf';
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Page title="Result" action={<Button onClick={download}><Download className="h-4 w-4" />Export PDF</Button>}>
      <Card className="mb-4"><CardContent className="grid gap-4 p-6 md:grid-cols-5">
        <Stat label="User" value={attempt.user.name} />
        <Stat label="Quiz" value={attempt.quiz.title} />
        <Stat label="Date" value={new Date(attempt.submittedAt ?? attempt.startedAt).toLocaleDateString()} />
        <Stat label="Score" value={`${attempt.score}/${attempt.maxScore}`} />
        <Badge className="justify-center text-base">{attempt.category} · {attempt.percentage}%</Badge>
      </CardContent></Card>
      {attempt.disconnects > 0 && <Badge variant="outline" className="mb-4">Disconnects: {attempt.disconnects}</Badge>}
      <Card className="mb-4"><CardContent className="h-80 p-6"><ResponsiveContainer><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Legend /><Bar dataKey="earned" fill="#2563eb" /><Bar dataKey="possible" fill="#94a3b8" /></BarChart></ResponsiveContainer></CardContent></Card>
      <BreakdownTable rows={attempt.breakdown} />
    </Page>
  );
}

function HistoryPage() {
  const { data, loading } = useQuery<any>(HISTORY);
  if (loading) return <Page><p>Loading history...</p></Page>;
  const attempts = [...data.myAttempts].filter((a: Attempt) => a.status !== 'in_progress').sort((a: Attempt, b: Attempt) => new Date(b.submittedAt ?? b.startedAt).getTime() - new Date(a.submittedAt ?? a.startedAt).getTime());
  return <Page title="History"><Table><TableHeader><TableRow><TableHead>Quiz</TableHead><TableHead>Date</TableHead><TableHead>Score</TableHead><TableHead>Category</TableHead><TableHead /></TableRow></TableHeader><TableBody>{attempts.map((a: Attempt) => <TableRow key={a.id}><TableCell>{a.quiz.title}</TableCell><TableCell>{new Date(a.submittedAt ?? a.startedAt).toLocaleString()}</TableCell><TableCell>{a.score}/{a.maxScore} · {a.percentage}%</TableCell><TableCell><Badge>{a.category}</Badge></TableCell><TableCell><Button asChild variant="outline" size="sm"><Link to={`/attempts/${a.id}`}>Result</Link></Button></TableCell></TableRow>)}</TableBody></Table></Page>;
}

function BreakdownTable({ rows }: { rows: Breakdown[] }) {
  return <Table><TableHeader><TableRow><TableHead>Question</TableHead><TableHead>Your answer</TableHead><TableHead>Correct answer</TableHead><TableHead>Result</TableHead><TableHead>Points</TableHead></TableRow></TableHeader><TableBody>{rows.map((b) => <TableRow key={b.questionId}><TableCell>{b.questionText}</TableCell><TableCell>{b.selectedOption >= 0 ? b.options[b.selectedOption] : 'No answer'}</TableCell><TableCell>{b.options[b.correctOption]}</TableCell><TableCell>{b.isCorrect ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <XCircle className="h-5 w-5 text-destructive" />}</TableCell><TableCell>{b.earnedPoints}/{b.points}</TableCell></TableRow>)}</TableBody></Table>;
}

function Page({ title, action, children }: { title?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-6xl px-4 py-6"><div className="mb-6 flex items-center justify-between gap-4">{title && <h1 className="text-3xl font-semibold tracking-normal">{title}</h1>}{action}</div>{children}</main>;
}
function Field({ label, value, onChange, type = 'text' }: { label: string; value: string | number; onChange: (value: string) => void; type?: string }) {
  return <FormItem><FormLabel>{label}</FormLabel><FormControl><Input type={type} value={value} onChange={(e) => onChange(e.target.value)} required /></FormControl></FormItem>;
}
function Stat({ label, value }: { label: string; value: string }) {
  return <div><p className="text-sm text-muted-foreground">{label}</p><p className="font-semibold">{value}</p></div>;
}
function blankQuestion(order: number): Question {
  return { text: '', options: ['', '', '', ''], correctOption: 0, points: 10, order };
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function App() {
  return (
    <ApolloProvider client={client}>
      <AuthProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/quizzes" element={<ProtectedRoute><QuizzesPage /></ProtectedRoute>} />
            <Route path="/quizzes/new" element={<ProtectedRoute><QuizFormPage /></ProtectedRoute>} />
            <Route path="/quizzes/:id/edit" element={<ProtectedRoute><QuizFormPage /></ProtectedRoute>} />
            <Route path="/quizzes/:id/attempt" element={<ProtectedRoute><AttemptPage /></ProtectedRoute>} />
            <Route path="/quizzes/:id" element={<ProtectedRoute><QuizDetailPage /></ProtectedRoute>} />
            <Route path="/attempts/:id" element={<ProtectedRoute><ResultPage /></ProtectedRoute>} />
            <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/quizzes" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ApolloProvider>
  );
}
