import { useEffect, useId, useState } from 'react'
import { UserRoundPlus, X } from 'lucide-react'
import type { PatientSummary } from '../../shared/types'
import { ErrorBox, fullName, padDate } from './common'
import { useDirectory } from './directory'
import { Button } from '@/components/ui/button'
import { CommandItem, CommandList } from '@/components/ui/command'
import { Label } from '@/components/ui/field'
import { PopoverContent } from '@/components/ui/popover'
import { SearchInput } from '@/components/ui/search-input'

const patientLabel = (person: PatientSummary) => fullName(person) + ' · ' + padDate(person.birthDate)

type Props = {
  mode: 'booking' | 'access' | 'document'
  select: (person: PatientSummary, query: string) => void
  add?: () => void
  initialQuery?: string
}

export function PatientPicker({mode, select, add, initialQuery = ''}: Props) {
  const id = useId()
  const booking = mode === 'booking'
  const documentSearch = mode === 'document'
  const label = booking ? 'Patient' : documentSearch ? 'Akte suchen' : 'Patient suchen'
  const [query, search] = useState(initialQuery)
  const [open, show] = useState(!booking)
  const [index, highlight] = useState(0)
  const expanded = open && (!documentSearch || !!query.trim())
  const {data, error} = useDirectory(query, 0, mode === 'access' ? 8 : 20, expanded)
  const matches = data?.items ?? []
  const active = matches[index] ? index : 0
  const activeId = matches[active] ? id + '-' + active : undefined
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({block:'nearest'})
  }, [activeId])

  const results = <>
    <CommandList id={id + '-list'} aria-label="Patientenvorschläge" className="patient-options" aria-busy={!data && !error}>
      {matches.map((person, i) => <CommandItem key={person.id} id={id + '-' + i}
        aria-selected={i === active} onClick={() => select(person, query)}>
        {patientLabel(person)}
      </CommandItem>)}
    </CommandList>
    {error ? <ErrorBox message={error}/> :
      <small aria-live="polite">
        {!data ? 'Suche läuft …' : !matches.length ? 'Keine Treffer' : data.total > matches.length
          ? 'Die ersten ' + matches.length + ' von ' + data.total + ' Treffern. Suche verfeinern.'
          : data.total + ' Treffer'}
      </small>}
    {add && data?.total === 0 && <Button variant="plain" type="button" onPress={add}>
      <UserRoundPlus/>Neuen Patienten anlegen
    </Button>}
  </>

  return <div className={booking ? 'wide patient-choice' : 'wide'} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) show(false)
  }}>
    {booking && <div>
      <Label htmlFor={id}>{label}</Label>
      {add && <Button variant="link" type="button" onPress={add}><UserRoundPlus size={14}/>Neu anlegen</Button>}
    </div>}
    <SearchInput id={id} type="text" role="combobox" data-focus={mode === 'access' || undefined}
      aria-label={booking ? undefined : label} aria-autocomplete="list" aria-expanded={expanded}
      aria-controls={expanded ? id + '-list' : undefined} aria-activedescendant={activeId}
      maxLength={120} required={booking} placeholder={booking ? 'Name oder Geburtsdatum suchen' : label}
      value={query} onChange={event => {search(event.target.value); highlight(0); show(true)}}
      onFocus={() => show(true)} onClick={() => show(true)}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
        if (event.key === 'Escape' && expanded) {
          event.preventDefault()
          event.stopPropagation()
          show(false)
        } else if (event.key === 'Enter') {
          event.preventDefault()
          if (!expanded) show(true)
          else if (matches[active]) select(matches[active], query)
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          show(true)
          const next = active + (event.key === 'ArrowDown' ? 1 : -1)
          highlight(Math.max(0, Math.min(matches.length - 1, next)))
        }
      }}/>
    {expanded && (booking
      ? <PopoverContent className="results" aria-label="Patientenauswahl">{results}</PopoverContent>
      : results)}
  </div>
}

export function ScopePatientPicker({patient, pick}: {patient?: PatientSummary, pick: (person?: PatientSummary) => void}) {
  const [query, search] = useState('')
  return patient ? <div className="wide settings-inline">
    <b className="grow">{patientLabel(patient)}</b>
    <Button variant="ghost" aria-label="Patient ändern" type="button" onPress={() => pick(undefined)}><X/></Button>
  </div> : <PatientPicker mode="access" initialQuery={query} select={(person, text) => {search(text); pick(person)}}/>
}
