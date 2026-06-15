import { describe, it, expect } from 'vitest'
import { generateContactTasks, maskPhone } from '../tasks'

describe('maskPhone', () => {
  it('11자리 번호를 마스킹한다', () => {
    expect(maskPhone('01012345678')).toBe('010-****-5678')
  })
  it('하이픈 포함 번호도 마스킹한다', () => {
    expect(maskPhone('010-1234-5678')).toBe('010-****-5678')
  })
  it('인식 불가한 번호는 ****을 반환한다', () => {
    expect(maskPhone('abc')).toBe('****')
  })
})

describe('generateContactTasks', () => {
  const base = {
    shopId: 'shop-1',
    customerId: 'cust-1',
    appointmentId: 'appt-1',
    revisitDays: 28,
    visitCompleted: false,
  }

  it('내일 예약이면 오늘 reservation_reminder 태스크를 생성한다', () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const dateStr = tomorrow.toISOString().split('T')[0]

    const tasks = generateContactTasks({ ...base, appointmentDate: dateStr })
    expect(tasks).toHaveLength(1)
    expect(tasks[0].task_type).toBe('reservation_reminder')
    expect(tasks[0].priority_score).toBe(90)
  })

  it('방문 완료 시 thank_you, review_request, revisit 태스크를 생성한다', () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const dateStr = yesterday.toISOString().split('T')[0]

    const tasks = generateContactTasks({ ...base, appointmentDate: dateStr, visitCompleted: true })
    const types = tasks.map(t => t.task_type)
    expect(types).toContain('thank_you')
    expect(types).toContain('review_request')
    expect(types).toContain('revisit')
  })

  it('마지막 방문이 60일 이상이면 dormant 태스크를 생성한다', () => {
    const longAgo = new Date()
    longAgo.setDate(longAgo.getDate() - 65)
    const dateStr = longAgo.toISOString().split('T')[0]

    const tasks = generateContactTasks({
      ...base,
      appointmentDate: dateStr,
      lastVisitDate: dateStr,
      visitCompleted: false,
    })
    const types = tasks.map(t => t.task_type)
    expect(types).toContain('dormant')
  })
})
