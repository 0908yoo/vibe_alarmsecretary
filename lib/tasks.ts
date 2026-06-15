export interface TaskInput {
  appointmentDate: string
  visitCompleted: boolean
  lastVisitDate?: string
  revisitDays: number
  customerId: string
  shopId: string
  appointmentId: string
}

export interface TaskToCreate {
  shop_id: string
  customer_id: string
  appointment_id: string
  task_type: string
  due_date: string
  status: 'pending'
  priority_score: number
}

function toDateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

function diffDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86400000)
}

export function generateContactTasks(input: TaskInput): TaskToCreate[] {
  const tasks: TaskToCreate[] = []
  const today = toDateOnly(new Date())
  const apptDate = toDateOnly(new Date(input.appointmentDate))
  const diff = diffDays(apptDate, today)

  const base = {
    shop_id: input.shopId,
    customer_id: input.customerId,
    appointment_id: input.appointmentId,
    status: 'pending' as const,
  }

  if (diff === 1) {
    tasks.push({ ...base, task_type: 'reservation_reminder', due_date: formatDate(today), priority_score: 90 })
  }
  if (diff === 0) {
    tasks.push({ ...base, task_type: 'reservation_reminder', due_date: formatDate(today), priority_score: 95 })
  }

  if (input.visitCompleted) {
    const d1 = new Date(apptDate); d1.setDate(d1.getDate() + 1)
    const d2 = new Date(apptDate); d2.setDate(d2.getDate() + 2)
    const dr = new Date(apptDate); dr.setDate(dr.getDate() + input.revisitDays)

    tasks.push({ ...base, task_type: 'thank_you', due_date: formatDate(d1), priority_score: 80 })
    tasks.push({ ...base, task_type: 'review_request', due_date: formatDate(d2), priority_score: 70 })
    tasks.push({ ...base, task_type: 'revisit', due_date: formatDate(dr), priority_score: 60 })
  }

  if (input.lastVisitDate) {
    const lastVisit = toDateOnly(new Date(input.lastVisitDate))
    if (diffDays(today, lastVisit) >= 60) {
      tasks.push({ ...base, task_type: 'dormant', due_date: formatDate(today), priority_score: 50 })
    }
  }

  return tasks
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 11) return `${digits.slice(0, 3)}-****-${digits.slice(7)}`
  if (digits.length === 10) return `${digits.slice(0, 3)}-***-${digits.slice(6)}`
  return '****'
}
