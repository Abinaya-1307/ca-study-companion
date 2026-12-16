// Auto-generated from your database schema — do not edit by hand.
// Regenerates automatically whenever a table is created or altered.

export type ChaptersRow = {
  id: string
  userId: string
  subjectId: string
  name: string
  sortOrder: number | string
  createdAt: string
}

export type CircleMembersRow = {
  id: string
  userId: string
  circleId: string
  displayLabel: string
  joinedAt: string
}

export type CircleStatusRow = {
  id: string
  userId: string
  circleId: string
  course: string
  currentTopic: string
  todayMinutes: number | string
  dailyTargetMinutes: number | string
  updatedAt: string
}

export type CirclesRow = {
  id: string
  userId: string
  inviteCode: string
  name: string
  createdAt: string
}

export type ExamAttemptsRow = {
  id: string
  userId: string
  course: string
  examDate: string | null
  dailyTargetMinutes: number | string
  sharingEnabled: boolean
  createdAt: string
}

export type NudgesRow = {
  id: string
  userId: string
  circleId: string
  message: string
  createdAt: string
}

export type PlanItemsRow = {
  id: string
  userId: string
  topicId: string | null
  title: string
  plannedDate: string
  plannedMinutes: number | string
  status: string
  sortOrder: number | string
  createdAt: string
}

export type SessionNotesRow = {
  id: string
  userId: string
  sessionId: string
  note: string
  createdAt: string
}

export type StudySessionsRow = {
  id: string
  userId: string
  topicId: string | null
  subjectName: string
  topicName: string
  plannedMinutes: number | string
  actualMinutes: number | string
  difficulty: string | null
  startedAt: string
  finishedAt: string | null
  circleId: string | null
}

export type SubjectsRow = {
  id: string
  userId: string
  name: string
  sortOrder: number | string
  createdAt: string
}

export type TopicProgressRow = {
  id: string
  userId: string
  topicId: string
  status: string
  completedAt: string | null
  updatedAt: string
}

export type TopicsRow = {
  id: string
  userId: string
  chapterId: string
  name: string
  estimatedMinutes: number | string
  difficulty: number | string
  sortOrder: number | string
  createdAt: string
}
