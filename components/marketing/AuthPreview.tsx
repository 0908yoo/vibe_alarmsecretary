import { Icon } from '@/components/ui/Icons'

const previewTasks = [
  { label: '예약 안내', count: 2, tone: 'bg-sky-50 text-sky-800 border-sky-100' },
  { label: '후기 요청', count: 1, tone: 'bg-amber-50 text-amber-800 border-amber-100' },
  { label: '재방문', count: 3, tone: 'bg-orange-50 text-orange-800 border-orange-100' },
]

export function AuthPreview() {
  return (
    <section className="mb-7">
      <div className="mb-5">
        <div className="mb-3 inline-flex items-center gap-2 rounded-md bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800">
          <Icon name="spark" className="h-4 w-4" />
          1인샵 오늘 연락 보드
        </div>
        <h2 className="text-balance text-2xl font-extrabold leading-tight text-slate-950">
          예약 캡처 한 장이면 오늘 보낼 연락이 정리됩니다
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          네이버 예약, 카톡, 장부 사진에서 고객과 일정을 읽고 바로 복사할 문구까지 준비합니다.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">오늘 처리할 연락</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-950">6건</p>
          </div>
          <div className="shrink-0 rounded-md bg-teal-800 px-3 py-2 text-right text-white">
            <p className="text-[11px] font-semibold text-teal-100">예상 소요</p>
            <p className="text-sm font-bold">4분</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {previewTasks.map(task => (
            <div key={task.label} className={`rounded-md border p-2 ${task.tone}`}>
              <p className="text-[11px] font-bold">{task.label}</p>
              <p className="mt-1 text-lg font-extrabold">{task.count}명</p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-lg bg-[#f4f8f6] p-3">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
            <Icon name="message" className="h-4 w-4 text-teal-800" />
            고객에게 보낼 문구
          </div>
          <div className="break-words rounded-lg rounded-tl-sm bg-white px-3 py-2 text-sm leading-6 text-slate-800 shadow-sm [overflow-wrap:anywhere]">
            민지님, 내일 오후 2시 젤네일 예약 안내드려요. 편하게 오시면 바로 도와드릴게요.
          </div>
        </div>
      </div>
    </section>
  )
}
