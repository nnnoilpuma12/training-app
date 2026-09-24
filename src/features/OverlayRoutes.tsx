import { useAppStore } from '@/store/appStore'
import type { Settings } from '@/store/settings'
import type { Tokens } from '@/theme/tokens'
import { PickerScreen } from '@/features/PickerScreen'
import { RecordScreen } from '@/features/RecordScreen'
import { CardioRecordScreen } from '@/features/CardioRecordScreen'
import { SaveScreen } from '@/features/SaveScreen'
import { DetailScreen } from '@/features/DetailScreen'
import { SettingsScreen } from '@/features/SettingsScreen'

interface OverlayRoutesProps {
  tk: Tokens
  settings: Settings
}

/**
 * オーバーレイ画面（view != null のとき）の描画。
 * 画面の出し分けは view.screen ただ一つで決まり、戻る操作は appStore の goBack に
 * 一元化されている（App.tsx はシェルと通知だけを持つ）。
 */
export function OverlayRoutes({ tk, settings }: OverlayRoutesProps) {
  const {
    exercises,
    view,
    go,
    goBack,
    reload,
    liveEx,
    openRecord,
    openAdd,
    save,
    saveCardio,
    editExercise,
    removeExercise,
  } = useAppStore()

  if (!view) return null

  if (view.screen === 'record' && view.ex) {
    const ex = liveEx(view.ex)
    // 有酸素は計測軸が別（時間・距離）なので専用画面。回数のみは重さ欄を伏せた RecordScreen。
    return ex.type === '有酸素' ? (
      <CardioRecordScreen
        ex={ex}
        tk={tk}
        editSession={view.editSession}
        date={view.date}
        onBack={goBack}
        onSave={(cardio) => saveCardio(ex, cardio)}
      />
    ) : (
      <RecordScreen
        ex={ex}
        settings={settings}
        tk={tk}
        editSession={view.editSession}
        date={view.date}
        repsOnly={ex.type === '回数'}
        onBack={goBack}
        onSave={(sets) => save(ex, sets)}
      />
    )
  }

  if (view.screen === 'picker') {
    return (
      <PickerScreen
        exercises={exercises}
        tk={tk}
        onBack={goBack}
        onPick={(ex) => openRecord(ex, view.date, 'picker', view.origin)}
        onAdd={openAdd}
        onDelete={removeExercise}
        onUpdate={editExercise}
      />
    )
  }

  if (view.screen === 'save' && view.result) {
    return (
      <SaveScreen
        result={{ ...view.result, ex: liveEx(view.result.ex) }}
        tk={tk}
        onHome={goBack}
        onHistory={() => {
          if (view.result?.date) useAppStore.getState().setCalSel(view.result.date)
          useAppStore.getState().setTab('calendar')
        }}
        onDetail={(ex) => go({ screen: 'detail', ex })}
      />
    )
  }

  if (view.screen === 'detail' && view.ex) {
    return (
      <DetailScreen
        ex={liveEx(view.ex)}
        tk={tk}
        onBack={goBack}
        onRecord={(ex) => openRecord(ex, undefined, 'detail')}
        onUpdate={editExercise}
        onDelete={async (id) => {
          await removeExercise(id)
          goBack()
        }}
      />
    )
  }

  if (view.screen === 'settings') {
    return <SettingsScreen tk={tk} onBack={goBack} onDataChanged={reload} />
  }

  return null
}
