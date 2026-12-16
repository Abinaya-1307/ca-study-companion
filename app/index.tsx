import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Home as HomeIcon,
  ListChecks,
  Pause,
  Play,
  Plus,
  Send,
  UsersRound,
} from '@blinkdotnew/mobile-ui';
import {
  Button as MobileButton,
  H1 as MobileH1,
  H2 as MobileH2,
  Input,
  Paragraph as MobileParagraph,
  ScrollView,
  Separator,
  SizableText as MobileText,
  XStack,
  YStack,
} from '@blinkdotnew/mobile-ui';
import { Screen } from '@/components/Screen';
import { blink } from '@/lib/blink';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ExamAttemptsRow } from '@/lib/db-types';

const INK = '#14231F';
const SECONDARY = '#5A6B66';
const ACCENT = '#0F7D68';
const TINT = '#E3F4EF';
const BG = '#FBFDFC';
const LINE = '#E4ECE9';
const TAB_ITEMS = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'plan', label: 'Plan', Icon: CalendarDays },
  { id: 'syllabus', label: 'Syllabus', Icon: BookOpen },
  { id: 'circle', label: 'Circle', Icon: UsersRound },
  { id: 'progress', label: 'Progress', Icon: ChartNoAxesColumnIncreasing },
] as const;
type MainTab = (typeof TAB_ITEMS)[number]['id'];
type Page = MainTab | 'signin' | 'onboarding' | 'timer' | 'feedback' | 'profile';

function Button(props: ComponentProps<typeof MobileButton>) {
  return <MobileButton {...props} fontFamily="Inter_500Medium" />;
}

function SizableText(props: ComponentProps<typeof MobileText>) {
  const weight = String(props.fontWeight ?? '400');
  const fontFamily = weight === '700' || weight === '800' ? 'Inter_700Bold' : weight === '600' ? 'Inter_600SemiBold' : weight === '500' ? 'Inter_500Medium' : 'Inter_400Regular';
  return <MobileText {...props} fontFamily={fontFamily} />;
}

function H1(props: ComponentProps<typeof MobileH1>) {
  return <MobileH1 {...props} fontFamily="Inter_600SemiBold" />;
}

function H2(props: ComponentProps<typeof MobileH2>) {
  return <MobileH2 {...props} fontFamily="Inter_600SemiBold" />;
}

function Paragraph(props: ComponentProps<typeof MobileParagraph>) {
  return <MobileParagraph {...props} fontFamily="Inter_400Regular" />;
}

const SAMPLE_SESSIONS = [
  { title: 'Focused study', time: '8:30 AM', duration: '45 min', state: 'done' },
  { title: 'Practice questions', time: '10:00 AM', duration: '60 min', state: 'next' },
  { title: 'Review notes', time: '2:30 PM', duration: '45 min', state: 'pending' },
] as const;

function FadeContent({ children }: { children: React.ReactNode }) {
  const reducedMotion = useReducedMotion();
  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInUp.duration(450)}
      style={{ flex: 1 }}
    >
      {children}
    </Animated.View>
  );
}

function SectionHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <XStack alignItems="center" justifyContent="space-between" paddingTop="$5" paddingBottom="$3">
      <H2 color={INK} fontSize={19} fontWeight="600">{title}</H2>
      {action ? <Button chromeless height={40} color={ACCENT} fontSize={14} onPress={onAction}>{action}</Button> : null}
    </XStack>
  );
}

export default function Home() {
  const queryClient = useQueryClient();
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const [page, setPage] = useState<Page>('home');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [user, setUser] = useState<{ id: string; email?: string; displayName?: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [saving, setSaving] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [course, setCourse] = useState('CA Intermediate');
  const [examDate, setExamDate] = useState('');
  const [targetHours, setTargetHours] = useState('4');
  const [circleChoice, setCircleChoice] = useState<'create' | 'join' | 'alone'>('alone');
  const [inviteCode, setInviteCode] = useState('');
  const [circleCode, setCircleCode] = useState('');
  const [circleError, setCircleError] = useState('');
  const [profileAttemptId, setProfileAttemptId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState('Today');
  const [sessionState, setSessionState] = useState<'idle' | 'running' | 'paused'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [feedback, setFeedback] = useState('Comfortable');
  const [note, setNote] = useState('');
  const [completed, setCompleted] = useState(false);
  const [dailyTarget, setDailyTarget] = useState('4');
  const [shareProgress, setShareProgress] = useState(true);
  const [syllabusItems, setSyllabusItems] = useState<string[]>([]);
  const [newTopic, setNewTopic] = useState('');
  const [notice, setNotice] = useState('');
  const [partnerNudge, setPartnerNudge] = useState('');

  useEffect(() => {
    const unsubscribe = blink.auth.onAuthStateChanged((state) => {
      setUser(state.user ? {
        id: state.user.id,
        email: state.user.email,
        displayName: state.user.displayName,
      } : null);
      if (!state.isLoading) setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (user && page === 'signin') setPage('home');
  }, [user, page]);

  const profileQuery = useQuery({
    queryKey: ['exam-attempts', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return [];
      return blink.db.table<ExamAttemptsRow>('exam_attempts').list({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        limit: 1,
      });
    },
  });

  useEffect(() => {
    if (!user || !profileQuery.isSuccess) return;
    const attempt = profileQuery.data?.[0];
    if (attempt) {
      setProfileAttemptId(attempt.id);
      setCourse(attempt.course);
      setExamDate(attempt.examDate ?? '');
      setDailyTarget(String(Number(attempt.dailyTargetMinutes ?? 240) / 60));
      setTargetHours(String(Number(attempt.dailyTargetMinutes ?? 240) / 60));
      setShareProgress(attempt.sharingEnabled ?? true);
      if (page === 'signin') setPage('home');
    } else if (page === 'home' || page === 'signin') {
      setPage('onboarding');
    }
  }, [user, profileQuery.data, profileQuery.isSuccess, page]);

  useEffect(() => {
    if (sessionState !== 'running') return;
    const timer = setInterval(() => setSecondsLeft((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [sessionState]);

  useEffect(() => {
    if (secondsLeft === 0 && sessionState === 'running') setSessionState('paused');
  }, [secondsLeft, sessionState]);

  const daysToExam = useMemo(() => {
    if (!examDate) return null;
    const days = Math.ceil((new Date(examDate).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000);
    return Math.max(0, days);
  }, [examDate]);

  const goTab = (tab: MainTab) => {
    setActiveTab(tab);
    setPage(tab);
    setNotice('');
  };

  const handleAuth = async () => {
    setAuthError('');
    if (!email.trim() || !password) {
      setAuthError('Enter your email and password to continue.');
      return;
    }
    setSaving(true);
    try {
      if (authMode === 'signup') await blink.auth.signUp({ email: email.trim(), password });
      else await blink.auth.signInWithEmail(email.trim(), password);
      setPage(authMode === 'signup' ? 'onboarding' : 'home');
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'We could not sign you in. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveOnboarding = async () => {
    if (!user) return;
    setSaving(true);
    setCircleError('');
    try {
      const attempts = blink.db.table<ExamAttemptsRow>('exam_attempts');
      if (profileAttemptId) {
        await attempts.update(profileAttemptId, {
          course,
          examDate: examDate || null,
          dailyTargetMinutes: Math.round(Number(targetHours || 4) * 60),
          sharingEnabled: shareProgress,
        });
      } else {
        await attempts.create({
          userId: user.id,
          course,
          examDate: examDate || null,
          dailyTargetMinutes: Math.round(Number(targetHours || 4) * 60),
          sharingEnabled: shareProgress,
        });
      }
      setDailyTarget(targetHours || '4');
      if (circleChoice === 'create' || circleChoice === 'join') {
        const circles = blink.db.table('circles');
        const members = blink.db.table('circle_members');
        const statuses = blink.db.table('circle_status');
        let circleId = '';
        if (circleChoice === 'create') {
          const code = Math.random().toString(36).slice(2, 8).toUpperCase();
          const circle = await circles.create({ inviteCode: code, name: 'Study circle', userId: user.id });
          circleId = String(circle.id);
          setCircleCode(code);
        } else {
          const found = await circles.list({ where: { inviteCode: inviteCode.trim().toUpperCase() }, limit: 1 });
          if (!found.length) throw new Error('That invite code was not found. Check it and try again.');
          circleId = String(found[0].id);
        }
        await members.create({ circleId, userId: user.id, displayLabel: 'Study partner' });
        await statuses.create({
          circleId,
          userId: user.id,
          course,
          currentTopic: 'Ready to study',
          todayMinutes: 0,
          dailyTargetMinutes: Math.round(Number(targetHours || 4) * 60),
        });
      }
      await queryClient.invalidateQueries({ queryKey: ['exam-attempts', user.id] });
      await profileQuery.refetch();
      setPage('home');
    } catch (error) {
      setCircleError(error instanceof Error ? error.message : 'Your setup could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const finishSession = () => {
    setSessionState('idle');
    setPage('feedback');
  };

  const saveFeedback = async () => {
    setSaving(true);
    try {
      if (user) {
        const sessions = blink.db.table('study_sessions');
        const notes = blink.db.table('session_notes');
        const planned = 45;
        const actual = Math.max(1, planned - Math.floor(secondsLeft / 60));
        const session = await sessions.create({
          userId: user.id,
          subjectName: 'Study session',
          topicName: 'Focus block',
          plannedMinutes: planned,
          actualMinutes: actual,
          difficulty: feedback.toLowerCase(),
          startedAt: new Date(Date.now() - actual * 60000).toISOString(),
          finishedAt: new Date().toISOString(),
        });
        if (note.trim()) await notes.create({ userId: user.id, sessionId: String(session.id), note: note.trim() });
      }
      setCompleted(true);
      setNotice('Session saved. Nice work showing up for your study plan.');
      setPage('home');
      setActiveTab('home');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Your session could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const addTopic = () => {
    if (!newTopic.trim()) return;
    setSyllabusItems((items) => [...items, newTopic.trim()]);
    setNewTopic('');
    setNotice('Topic added to your personal syllabus.');
  };

  const sendNudge = (message: string) => {
    setPartnerNudge(message);
    setNotice('Nudge sent to your study partner.');
  };

  const renderHeader = (title: string, back?: () => void, trailing?: React.ReactNode) => (
    <XStack alignItems="center" justifyContent="space-between" minHeight={52}>
      <XStack alignItems="center" gap="$2">
        {back ? <Button chromeless size="$3" onPress={back} aria-label="Go back"><ArrowLeft size={20} color={INK} /></Button> : null}
        <SizableText color={INK} fontSize={18} fontWeight="600">{title}</SizableText>
      </XStack>
      {trailing ?? null}
    </XStack>
  );

  const renderHome = () => (
    <ScrollView flex={1} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      <XStack alignItems="center" justifyContent="space-between" paddingTop="$2" paddingBottom="$4">
        <YStack gap="$1">
          <SizableText color={SECONDARY} fontSize={14}>A steady day starts here</SizableText>
          <H1 color={INK} fontSize={27} fontWeight="600">Good morning</H1>
        </YStack>
        <Button chromeless circular size="$4" onPress={() => setPage('profile')} aria-label="Open profile">
          <CircleUserRound size={25} color={ACCENT} />
        </Button>
      </XStack>
      <YStack backgroundColor={TINT} borderRadius={10} padding="$4" gap="$1">
        <SizableText color={ACCENT} fontSize={13} fontWeight="600">{user ? course : 'Your CA study plan'}</SizableText>
        <SizableText color={INK} fontSize={17} fontWeight="600">
          {daysToExam === null ? 'Set your exam date in your profile' : `${daysToExam} days to your exam`}
        </SizableText>
      </YStack>
      <SectionHeading title="Today’s study" action={`${completed ? '0.8' : '0.75'} / ${dailyTarget} hrs`} />
      <YStack gap="$2">
        <YStack height={7} backgroundColor={LINE} borderRadius={10} overflow="hidden">
          <YStack height={7} width={completed ? '30%' : '24%'} backgroundColor={ACCENT} borderRadius={10} />
        </YStack>
        <SizableText color={SECONDARY} fontSize={13}>{completed ? 'One focused session completed' : 'A little progress adds up.'}</SizableText>
      </YStack>
      <SectionHeading title="Today’s sessions" action="View plan" onAction={() => goTab('plan')} />
      <YStack>
        {SAMPLE_SESSIONS.map((item, index) => (
          <XStack key={item.title} gap="$3" paddingVertical="$3" borderBottomWidth={index === SAMPLE_SESSIONS.length - 1 ? 0 : 1} borderColor={LINE}>
            <YStack alignItems="center" width={22}>
              {item.state === 'done' ? <Check size={17} color={ACCENT} /> : <YStack width={9} height={9} borderRadius={8} backgroundColor={item.state === 'next' ? ACCENT : LINE} marginTop="$1" />}
              {index < SAMPLE_SESSIONS.length - 1 ? <YStack width={1} flex={1} minHeight={26} backgroundColor={LINE} marginTop="$2" /> : null}
            </YStack>
            <YStack flex={1} gap="$1">
              <SizableText color={INK} fontSize={15} fontWeight="500">{item.title}</SizableText>
              <SizableText color={SECONDARY} fontSize={13}>{item.time} · {item.duration}</SizableText>
            </YStack>
            <SizableText color={item.state === 'done' ? ACCENT : SECONDARY} fontSize={13} alignSelf="center">
              {item.state === 'done' ? 'Done' : item.state === 'next' ? 'Next up' : 'Pending'}
            </SizableText>
          </XStack>
        ))}
      </YStack>
      <Button backgroundColor={ACCENT} color="white" height={52} borderRadius={10} marginTop="$4" onPress={() => { setSecondsLeft(45 * 60); setSessionState('running'); setPage('timer'); }}>
        <Play size={18} color="white" /> Start session
      </Button>
      <SectionHeading title="Study partner" />
      <XStack alignItems="center" justifyContent="space-between" paddingVertical="$3" borderBottomWidth={1} borderColor={LINE}>
        <YStack gap="$1">
          <SizableText color={INK} fontSize={15} fontWeight="500">{user ? 'Your study circle' : 'Stay accountable together'}</SizableText>
          <SizableText color={SECONDARY} fontSize={13}>{partnerNudge || 'Partner status will appear here'}</SizableText>
        </YStack>
        <Button chromeless onPress={() => goTab('circle')}><ChevronRight size={19} color={SECONDARY} /></Button>
      </XStack>
      {notice ? <SizableText color={ACCENT} fontSize={13} paddingTop="$3">{notice}</SizableText> : null}
    </ScrollView>
  );

  const renderPlan = () => (
    <ScrollView flex={1} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      {renderHeader('Plan')}
      <Paragraph color={SECONDARY} fontSize={14} marginTop="$2">A realistic rhythm for the time you have.</Paragraph>
      <XStack gap="$2" paddingVertical="$4">
        {['Today', 'Tomorrow', 'This Week'].map((day) => (
          <Button key={day} flex={1} height={42} borderRadius={10} backgroundColor={selectedDay === day ? TINT : BG} borderWidth={1} borderColor={selectedDay === day ? ACCENT : LINE} color={selectedDay === day ? ACCENT : SECONDARY} onPress={() => setSelectedDay(day)}>
            {day}
          </Button>
        ))}
      </XStack>
      <SizableText color={SECONDARY} fontSize={13} paddingBottom="$2">{selectedDay} · {selectedDay === 'Today' ? '2 hr 30 min planned' : 'Plan is ready to build from your syllabus'}</SizableText>
      <YStack>
        {(selectedDay === 'Today' ? SAMPLE_SESSIONS : []).map((item, index) => (
          <XStack key={item.title} alignItems="center" gap="$3" paddingVertical="$4" borderBottomWidth={1} borderColor={LINE}>
            <Clock3 size={18} color={ACCENT} />
            <YStack flex={1} gap="$1"><SizableText color={INK} fontSize={15}>{item.title}</SizableText><SizableText color={SECONDARY} fontSize={13}>{item.time} · {item.duration}</SizableText></YStack>
            <SizableText color={SECONDARY} fontSize={13}>{index === 0 ? 'Done' : 'Pending'}</SizableText>
          </XStack>
        ))}
      </YStack>
      {selectedDay !== 'Today' ? <YStack paddingVertical="$5" gap="$2"><SizableText color={INK} fontSize={16} fontWeight="500">No sessions planned yet</SizableText><SizableText color={SECONDARY} fontSize={14}>Add topics to your syllabus to shape a daily plan that fits your available study hours.</SizableText></YStack> : null}
      {notice ? <SizableText color={ACCENT} paddingTop="$3">{notice}</SizableText> : null}
    </ScrollView>
  );

  const renderSyllabus = () => (
    <ScrollView flex={1} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      {renderHeader('Syllabus')}
      <Paragraph color={SECONDARY} fontSize={14} marginTop="$2">Build your own paper, chapter and topic outline. No syllabus is prefilled.</Paragraph>
      <SectionHeading title="Your topics" action="Add as you study" />
      {syllabusItems.length === 0 ? (
        <YStack borderTopWidth={1} borderBottomWidth={1} borderColor={LINE} paddingVertical="$4" gap="$2">
          <SizableText color={INK} fontSize={16} fontWeight="500">Start with a topic you want to cover</SizableText>
          <SizableText color={SECONDARY} fontSize={14}>Your syllabus is private and can be organized into papers and chapters.</SizableText>
        </YStack>
      ) : syllabusItems.map((item, index) => (
        <Pressable key={`${item}-${index}`} onPress={() => setNotice(`Marked “${item}” complete.`)}>
          <XStack alignItems="center" justifyContent="space-between" paddingVertical="$4" borderBottomWidth={1} borderColor={LINE}>
            <YStack gap="$1"><SizableText color={INK} fontSize={15}>{item}</SizableText><SizableText color={SECONDARY} fontSize={13}>Personal topic · Tap to mark complete</SizableText></YStack>
            <Check size={18} color={LINE} />
          </XStack>
        </Pressable>
      ))}
      <XStack gap="$2" paddingTop="$4">
        <Input flex={1} value={newTopic} onChangeText={setNewTopic} placeholder="Add a topic" borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" />
        <Button width={52} height={52} backgroundColor={ACCENT} borderRadius={10} onPress={addTopic} aria-label="Add topic"><Plus color="white" size={20} /></Button>
      </XStack>
      {notice ? <SizableText color={ACCENT} paddingTop="$3">{notice}</SizableText> : null}
    </ScrollView>
  );

  const renderCircle = () => (
    <ScrollView flex={1} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      {renderHeader('Circle')}
      <Paragraph color={SECONDARY} fontSize={14} marginTop="$2">A quiet check-in with one study partner.</Paragraph>
      {!user ? (
        <YStack paddingVertical="$5" gap="$3"><SizableText color={INK} fontSize={16} fontWeight="500">Sign in to create or join your circle.</SizableText><Button backgroundColor={ACCENT} color="white" height={50} onPress={() => setPage('signin')}>Sign in</Button></YStack>
      ) : circleCode ? (
        <YStack paddingTop="$5" gap="$3">
          <SizableText color={INK} fontSize={17} fontWeight="600">Your circle is ready</SizableText>
          <SizableText color={SECONDARY} fontSize={14}>Share this private invite code with your study partner.</SizableText>
          <YStack padding="$4" backgroundColor={TINT} borderRadius={10}><SizableText color={ACCENT} fontSize={22} fontWeight="600" letterSpacing={3}>{circleCode}</SizableText></YStack>
        </YStack>
      ) : (
        <YStack paddingTop="$5" gap="$3">
          <SizableText color={INK} fontSize={17} fontWeight="600">Your study partner</SizableText>
          <XStack alignItems="center" justifyContent="space-between" paddingVertical="$4" borderBottomWidth={1} borderColor={LINE}>
            <YStack gap="$1"><SizableText color={INK} fontSize={15}>Partner status</SizableText><SizableText color={SECONDARY} fontSize={13}>No shared update yet</SizableText></YStack>
            <SizableText color={ACCENT} fontSize={13}>Check in</SizableText>
          </XStack>
          <SizableText color={SECONDARY} fontSize={13} paddingTop="$3">Send a gentle nudge</SizableText>
          <XStack gap="$2" flexWrap="wrap">
            {['Keep going', 'Nice session', 'You got this'].map((message) => <Button key={message} height={44} borderWidth={1} borderColor={LINE} borderRadius={10} backgroundColor={BG} color={ACCENT} onPress={() => sendNudge(message)}><Send size={15} color={ACCENT} />{message}</Button>)}
          </XStack>
          {partnerNudge ? <SizableText color={ACCENT} fontSize={14}>Sent: “{partnerNudge}”</SizableText> : null}
          {notice ? <SizableText color={ACCENT} fontSize={13}>{notice}</SizableText> : null}
        </YStack>
      )}
    </ScrollView>
  );

  const renderProgress = () => (
    <ScrollView flex={1} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      {renderHeader('Progress')}
      <Paragraph color={SECONDARY} fontSize={14} marginTop="$2">Small, consistent sessions build momentum.</Paragraph>
      <SectionHeading title="This week" />
      <YStack borderTopWidth={1} borderColor={LINE}>
        {[['Mon', 55], ['Tue', 78], ['Wed', 38], ['Thu', 68], ['Fri', 0], ['Sat', 0], ['Sun', 0]].map(([day, value]) => (
          <XStack key={String(day)} alignItems="center" gap="$3" paddingVertical="$3" borderBottomWidth={1} borderColor={LINE}>
            <SizableText width={34} color={SECONDARY} fontSize={13}>{day}</SizableText>
            <YStack flex={1} height={6} backgroundColor={LINE} borderRadius={10} overflow="hidden"><YStack height={6} width={`${value}%`} backgroundColor={ACCENT} borderRadius={10} /></YStack>
            <SizableText width={38} textAlign="right" color={SECONDARY} fontSize={13}>{value ? `${Math.round(Number(value) * 0.04)}m` : '—'}</SizableText>
          </XStack>
        ))}
      </YStack>
      <SectionHeading title="Syllabus progress" />
      <YStack paddingVertical="$4" borderTopWidth={1} borderBottomWidth={1} borderColor={LINE} gap="$2">
        <XStack justifyContent="space-between"><SizableText color={INK} fontSize={15}>Your subjects</SizableText><SizableText color={SECONDARY} fontSize={13}>{syllabusItems.length ? 'In progress' : 'Not started'}</SizableText></XStack>
        <SizableText color={SECONDARY} fontSize={13}>{syllabusItems.length ? `${syllabusItems.length} personal topic${syllabusItems.length === 1 ? '' : 's'} added` : 'Add papers and topics to see progress by subject.'}</SizableText>
      </YStack>
      {completed ? <SizableText color={ACCENT} paddingTop="$4">A study session is saved in your history.</SizableText> : null}
    </ScrollView>
  );

  const renderTimer = () => (
    <YStack flex={1}>
      {renderHeader('Study session', () => setPage('home'))}
      <YStack flex={1} justifyContent="center" alignItems="center" gap="$4">
        <SizableText color={SECONDARY} fontSize={14}>Focus session · 45 minutes</SizableText>
        <YStack width={232} height={232} borderRadius={120} borderWidth={2} borderColor={TINT} alignItems="center" justifyContent="center" gap="$2">
          <SizableText color={INK} fontSize={48} fontWeight="500">{`${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`}</SizableText>
          <SizableText color={SECONDARY} fontSize={13}>Study session</SizableText>
        </YStack>
        <SizableText color={SECONDARY} fontSize={14}>Choose a topic from your personal syllabus next.</SizableText>
        <XStack gap="$3" paddingTop="$2">
          <Button width={132} height={52} borderRadius={10} backgroundColor={TINT} color={ACCENT} onPress={() => setSessionState(sessionState === 'running' ? 'paused' : 'running')}>
            {sessionState === 'running' ? <Pause size={17} color={ACCENT} /> : <Play size={17} color={ACCENT} />}{sessionState === 'running' ? 'Pause' : 'Resume'}
          </Button>
          <Button width={132} height={52} borderRadius={10} backgroundColor={ACCENT} color="white" onPress={finishSession}>Finish</Button>
        </XStack>
        {sessionState === 'idle' ? <Button chromeless color={SECONDARY} onPress={() => setSessionState('running')}>Start timer</Button> : null}
      </YStack>
    </YStack>
  );

  const renderFeedback = () => (
    <ScrollView flex={1} showsVerticalScrollIndicator={false}>
      {renderHeader('Session check-in', () => setPage('home'))}
      <H1 color={INK} fontSize={26} fontWeight="600" marginTop="$4">How did that feel?</H1>
      <Paragraph color={SECONDARY} fontSize={14} marginTop="$2">A quick reflection helps shape your next study plan.</Paragraph>
      <YStack paddingTop="$4">
        {['Easy', 'Comfortable', 'Difficult', 'Revisit'].map((choice) => (
          <Pressable key={choice} onPress={() => setFeedback(choice)}>
            <XStack alignItems="center" justifyContent="space-between" paddingVertical="$4" borderBottomWidth={1} borderColor={LINE}>
              <SizableText color={INK} fontSize={16}>{choice}</SizableText>
              <YStack width={21} height={21} borderRadius={12} borderWidth={1} borderColor={feedback === choice ? ACCENT : LINE} backgroundColor={feedback === choice ? TINT : BG} alignItems="center" justifyContent="center">{feedback === choice ? <YStack width={9} height={9} borderRadius={5} backgroundColor={ACCENT} /> : null}</YStack>
            </XStack>
          </Pressable>
        ))}
      </YStack>
      <SizableText color={INK} fontSize={14} fontWeight="500" paddingTop="$5" paddingBottom="$2">Private note (optional)</SizableText>
      <Input value={note} onChangeText={setNote} placeholder="Anything to remember for next time?" multiline minHeight={96} borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" />
      <Button backgroundColor={ACCENT} color="white" height={52} borderRadius={10} marginTop="$5" disabled={saving} onPress={saveFeedback}>{saving ? 'Saving…' : 'Save session'}</Button>
    </ScrollView>
  );

  const renderProfile = () => (
    <ScrollView flex={1} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      {renderHeader('Profile', () => setPage('home'))}
      <YStack paddingTop="$4" gap="$2"><H1 color={INK} fontSize={25} fontWeight="600">Your study setup</H1><SizableText color={SECONDARY} fontSize={14}>{user?.email ?? 'Sign in to save your study setup.'}</SizableText></YStack>
      <YStack paddingTop="$4" gap="$3">
        <SizableText color={INK} fontSize={14} fontWeight="500">Course</SizableText>
        <XStack gap="$2">{['CA Intermediate', 'CA Final', 'Custom'].map((value) => <Button key={value} flex={1} height={44} borderRadius={10} borderWidth={1} borderColor={course === value ? ACCENT : LINE} backgroundColor={course === value ? TINT : BG} color={course === value ? ACCENT : SECONDARY} onPress={() => setCourse(value)}>{value === 'CA Intermediate' ? 'Inter' : value === 'CA Final' ? 'Final' : 'Custom'}</Button>)}</XStack>
        <SizableText color={INK} fontSize={14} fontWeight="500" paddingTop="$2">Exam date</SizableText>
        <Input value={examDate} onChangeText={setExamDate} placeholder="YYYY-MM-DD" borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" />
        <SizableText color={INK} fontSize={14} fontWeight="500" paddingTop="$2">Daily study target (hours)</SizableText>
        <Input keyboardType="decimal-pad" value={dailyTarget} onChangeText={setDailyTarget} placeholder="4" borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" />
        <XStack alignItems="center" justifyContent="space-between" paddingVertical="$3" borderTopWidth={1} borderBottomWidth={1} borderColor={LINE}>
          <YStack gap="$1"><SizableText color={INK} fontSize={15}>Share study progress</SizableText><SizableText color={SECONDARY} fontSize={13}>Private notes are never shared</SizableText></YStack>
          <Button height={40} borderRadius={10} backgroundColor={shareProgress ? TINT : BG} borderWidth={1} borderColor={shareProgress ? ACCENT : LINE} color={shareProgress ? ACCENT : SECONDARY} onPress={() => setShareProgress(!shareProgress)}>{shareProgress ? 'On' : 'Off'}</Button>
        </XStack>
        {user ? <Button backgroundColor={ACCENT} color="white" height={52} borderRadius={10} onPress={async () => { setSaving(true); try { await blink.auth.signOut(); setPage('home'); } finally { setSaving(false); } }}>Sign out</Button> : <Button backgroundColor={ACCENT} color="white" height={52} borderRadius={10} onPress={() => setPage('signin')}>Sign in</Button>}
      </YStack>
    </ScrollView>
  );

  const renderSignin = () => (
    <ScrollView flex={1} showsVerticalScrollIndicator={false}>
      {renderHeader('Sign in', () => setPage('home'))}
      <YStack flex={1} justifyContent="center" paddingTop="$8" gap="$3">
        <SizableText color={ACCENT} fontSize={13} fontWeight="600">CA STUDY COMPANION</SizableText>
        <H1 color={INK} fontSize={30} fontWeight="600">Make today count.</H1>
        <Paragraph color={SECONDARY} fontSize={15}>Sign in to save your plan and stay in sync with your study partner.</Paragraph>
        <SizableText color={INK} fontSize={14} fontWeight="500" paddingTop="$4">Email</SizableText>
        <Input autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} placeholder="you@example.com" borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" />
        <SizableText color={INK} fontSize={14} fontWeight="500" paddingTop="$2">Password</SizableText>
        <Input secureTextEntry value={password} onChangeText={setPassword} placeholder="Your password" borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" />
        {authError ? <SizableText color="#A43D32" fontSize={13}>{authError}</SizableText> : null}
        <Button backgroundColor={ACCENT} color="white" height={52} borderRadius={10} marginTop="$3" disabled={saving || authLoading} onPress={handleAuth}>{saving ? 'Please wait…' : authMode === 'signup' ? 'Create account' : 'Sign in'}</Button>
        <Button chromeless color={ACCENT} height={44} onPress={() => { setAuthMode(authMode === 'signin' ? 'signup' : 'signin'); setAuthError(''); }}>{authMode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}</Button>
        <Button chromeless color={SECONDARY} height={40} onPress={() => setPage('home')}>Browse the sample home</Button>
      </YStack>
    </ScrollView>
  );

  const renderOnboarding = () => {
    const stepTitles = ['Which course are you studying?', 'When is your exam?', 'How much time can you study each day?', 'Study with someone or on your own?'];
    const nextStep = () => {
      if (onboardingStep < 3) setOnboardingStep(onboardingStep + 1);
      else void saveOnboarding();
    };
    return (
      <ScrollView flex={1} showsVerticalScrollIndicator={false}>
        {renderHeader('Study setup', () => onboardingStep ? setOnboardingStep(onboardingStep - 1) : setPage('home'))}
        <YStack paddingTop="$6" gap="$3">
          <SizableText color={ACCENT} fontSize={13} fontWeight="600">STEP {onboardingStep + 1} OF 4</SizableText>
          <H1 color={INK} fontSize={26} fontWeight="600">{stepTitles[onboardingStep]}</H1>
          {onboardingStep === 0 ? <YStack gap="$2">{['CA Intermediate', 'CA Final', 'Custom'].map((value) => <Button key={value} height={52} borderRadius={10} backgroundColor={course === value ? TINT : BG} borderWidth={1} borderColor={course === value ? ACCENT : LINE} color={course === value ? ACCENT : INK} onPress={() => setCourse(value)}>{value}</Button>)}</YStack> : null}
          {onboardingStep === 1 ? <Input value={examDate} onChangeText={setExamDate} placeholder="YYYY-MM-DD" borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" /> : null}
          {onboardingStep === 2 ? <Input keyboardType="decimal-pad" value={targetHours} onChangeText={setTargetHours} placeholder="4 hours" borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" /> : null}
          {onboardingStep === 3 ? <YStack gap="$2">
            {(['create', 'join', 'alone'] as const).map((choice) => <Button key={choice} height={50} borderRadius={10} backgroundColor={circleChoice === choice ? TINT : BG} borderWidth={1} borderColor={circleChoice === choice ? ACCENT : LINE} color={circleChoice === choice ? ACCENT : INK} onPress={() => setCircleChoice(choice)}>{choice === 'create' ? 'Create a circle' : choice === 'join' ? 'Join with an invite code' : 'Study on my own'}</Button>)}
            {circleChoice === 'join' ? <Input autoCapitalize="characters" value={inviteCode} onChangeText={setInviteCode} placeholder="Invite code" borderColor={LINE} borderRadius={10} color={INK} outlineStyle="none" /> : null}
          </YStack> : null}
          {circleError ? <SizableText color="#A43D32" fontSize={13}>{circleError}</SizableText> : null}
          <Button backgroundColor={ACCENT} color="white" height={52} borderRadius={10} marginTop="$4" disabled={saving} onPress={nextStep}>{onboardingStep === 3 ? (saving ? 'Saving…' : 'Finish setup') : 'Continue'}</Button>
          <Button chromeless color={SECONDARY} height={44} onPress={() => setShareProgress(!shareProgress)}>Study progress sharing: {shareProgress ? 'On' : 'Off'}</Button>
        </YStack>
      </ScrollView>
    );
  };

  if (!fontsLoaded || authLoading) {
    return <Screen backgroundColor={BG}><YStack flex={1} justifyContent="center" padding="$6" gap="$3"><YStack height={18} width="45%" backgroundColor={TINT} borderRadius={4} /><YStack height={34} width="72%" backgroundColor={LINE} borderRadius={4} /><YStack height={8} width="100%" backgroundColor={LINE} borderRadius={5} marginTop="$4" /></YStack></Screen>;
  }

  const pageContent = page === 'home' ? renderHome()
    : page === 'plan' ? renderPlan()
      : page === 'syllabus' ? renderSyllabus()
        : page === 'circle' ? renderCircle()
          : page === 'progress' ? renderProgress()
            : page === 'timer' ? renderTimer()
              : page === 'feedback' ? renderFeedback()
                : page === 'profile' ? renderProfile()
                  : page === 'onboarding' ? renderOnboarding()
                    : renderSignin();

  return (
    <Screen backgroundColor={BG}>
      <YStack flex={1} width="100%" maxWidth={520} alignSelf="center" backgroundColor={BG} paddingHorizontal="$4">
        <FadeContent>{pageContent}</FadeContent>
        {TAB_ITEMS.some((item) => item.id === page) ? (
          <XStack minHeight={62} borderTopWidth={1} borderColor={LINE} backgroundColor={BG} justifyContent="space-between" alignItems="center" paddingTop="$2" paddingBottom="$1">
            {TAB_ITEMS.map(({ id, label, Icon }) => (
              <Button key={id} chromeless flex={1} minHeight={48} onPress={() => goTab(id)} gap="$1" aria-label={label}>
                <Icon size={20} color={activeTab === id ? ACCENT : SECONDARY} />
                <SizableText color={activeTab === id ? ACCENT : SECONDARY} fontSize={11}>{label}</SizableText>
              </Button>
            ))}
          </XStack>
        ) : null}
      </YStack>
    </Screen>
  );
}
