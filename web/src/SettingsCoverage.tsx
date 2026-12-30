import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Disclosure, DisclosureTrigger } from '@/components/ui/disclosure'
import { Form, Label } from '@/components/ui/field'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { FormField } from '@/components/form-field'
import { useFormDialog } from '@/components/use-form-dialog'
import { berlinTime } from '../../shared/practice-time'
import { grantForm } from './coverage-form'
import { ItemGroup } from '@/components/ui/item'
import { NativeSelect } from '@/components/ui/native-select'
import { useEffect, useState } from 'react'
import { CalendarClock, LockKeyhole, Plus } from 'lucide-react'
import type { PatientSummary, User } from '../../shared/types'
import { Actions, api, Avatar, Empty, ErrorBox, formatTimestamp, Loading, Modal, padDate, useAction, useQuery } from './common'
import { ScopePatientPicker } from './PatientPicker'
import { ConfirmChange, SettingsTitle, type Saved } from './SettingsParts'

type Grant = Omit<PatientSummary,'id'> & {
  id:string, patientId:string, startsAt:string, endsAt:string, revokedAt:string|null,
}
type Coverage = {coverageOnly:boolean, grants:Grant[]}
const label = (p: Omit<PatientSummary,'id'>) => p.firstName + ' ' + p.lastName + ' · ' + padDate(p.birthDate)
const path = (u: User) => '/coverage/' + u.id

export function SettingsCoverage({revision, saved}: {revision:number, saved:Saved}) {
  const {data: team,error} = useQuery<User[]>('/users',revision)
  const [picked,select] = useState('')
  if (!team) return <Loading error={error}/>
  const candidates = team.filter(u=>!u.teamOnly && !u.roles?.includes('admin') && (u.coverageOnly || u.permissions?.includes('core.patients.read')))
  const user = candidates.find(u=>u.id===picked) ?? candidates.find(u=>u.coverageOnly) ?? candidates[0]
  return <>
    <SettingsTitle title="Vertretung" subtitle="Zeitlich begrenzter Zugriff für einzelne Patienten. Nur die Praxisleitung kann Freigaben ändern."/>
    {!user ? <Empty icon={CalendarClock}>Legen Sie unter „Team“ eine Person mit Leserecht für Stammdaten an.</Empty> : <>
      <Label className="coverage-picker">Teammitglied
        <NativeSelect value={user.id} onChange={event=>select(event.target.value)}>
          {candidates.map(u=><option key={u.id} value={u.id}>{u.name} · {u.email}{u.coverageOnly ? ' · Vertretung' : ''}</option>)}
        </NativeSelect>
      </Label>
      <Access key={user.id} user={user} revision={revision} saved={message=>{select(user.id); saved(message)}}/>
    </>}
  </>
}

function Access({user, revision, saved}: {user:User, revision:number, saved:Saved}) {
  const {data,error} = useQuery<Coverage>(path(user),revision)
  const [dialog,open] = useState<'mode'|'grant'|Grant>()
  const [now,tick] = useState(Date.now)
  useEffect(()=>{
    const timer = window.setInterval(()=>tick(Date.now()),10000)
    return ()=>clearInterval(timer)
  },[])
  if (!data) return <Loading error={error}/>
  const close = ()=>open(undefined)
  const active = (g:Grant)=>!g.revokedAt && Date.parse(g.endsAt)>now
  const restricted = data.coverageOnly
  const mode = restricted ? 'Praxisweit freigeben' : 'Auf Vertretung beschränken'
  const ongoing = data.grants.filter(active)
  const grants = (rows:Grant[]) => <ItemGroup>
    {rows.map(g=><div className="settings-method coverage-grant" key={g.id}>
      <div className="grow">
        <b>{label(g)}</b>
        <small>{formatTimestamp(g.startsAt)} bis {formatTimestamp(g.endsAt)} Uhr</small>
      </div>
      <Badge className={active(g) && Date.parse(g.startsAt)<=now ? 'green' : ''}>
        {g.revokedAt ? 'Entzogen' : !active(g) ? 'Abgelaufen' : Date.parse(g.startsAt)>now ? 'Geplant' : 'Aktiv'}
      </Badge>
      {active(g) && <Button variant="outline" className="danger" onPress={()=>open(g)}>Entziehen</Button>}
    </div>)}
  </ItemGroup>
  return <>
    <div className="settings-user">
      <Avatar name={user.name} size={38}/>
      <div className="grow"><b>{user.name}</b>
        <small>{user.roleNames?.join(' · ')} · {restricted ? 'Nur freigegebene Patienten' : 'Praxisweit'}{!user.active ? ' · Deaktiviert' : !user.keycloakId ? ' · Ohne Zugang' : ''}</small>
      </div>
      {!ongoing.length && <Button variant="outline" onPress={()=>open('mode')}>{mode}</Button>}
      {restricted && user.active && <Button onPress={()=>open('grant')}><Plus/>Freigabe erteilen</Button>}
    </div>
    <div className="settings-note"><LockKeyhole size={17}/>{restricted
      ? 'Nach Ablauf oder Entzug bleibt die Beschränkung erhalten. Jede Änderung beendet laufende Sitzungen der Vertretung. Zeiten gelten für Berlin.'
      : 'Das Konto hat derzeit praxisweiten Zugriff im Rahmen seiner Rollen. Beschränken Sie es zuerst auf Vertretung. Danach sind nur explizit freigegebene Patienten sichtbar.'}</div>
    {restricted && (ongoing.length ? grants(ongoing) : <Empty icon={CalendarClock}>Keine aktiven oder geplanten Freigaben.</Empty>)}
    {data.grants.length>ongoing.length && <Disclosure className="coverage-history">
      <DisclosureTrigger>Abgelaufene und entzogene Freigaben ({data.grants.length-ongoing.length})</DisclosureTrigger>
      {grants(data.grants.filter(g=>!active(g)))}
    </Disclosure>}
    {dialog==='mode' && <ConfirmChange title={mode+'?'} label={mode} close={close} confirm={async()=>{
      await api(path(user),'PUT',{coverageOnly: !restricted})
      close()
      saved(restricted ? 'Praxisweiter Zugriff wiederhergestellt' : 'Auf Vertretung beschränkt')
    }}>
      {restricted ? <><b>{user.name}</b> erhält wieder Zugriff auf alle Patienten gemäß den zugewiesenen Rollen. Diese Änderung gilt unbefristet.</>
        : <><b>{user.name}</b> verliert den bisherigen praxisweiten Zugriff. Erteilen Sie anschließend für jeden vertretenen Fall eine befristete Freigabe. Die Stammdatenbearbeitung bleibt gesperrt.</>}
      {' '}Laufende Sitzungen werden beendet.
    </ConfirmChange>}
    {dialog==='grant' && <GrantEditor user={user} close={close} saved={()=>{close();saved('Freigabe erteilt')}}/>}
    {typeof dialog==='object' && <ConfirmChange title="Freigabe entziehen?" label="Jetzt entziehen" close={close} confirm={async()=>{
      await api(path(user)+'/grants/'+dialog.id,'DELETE')
      close()
      saved('Freigabe entzogen')
    }}>
      <b>{user.name}</b> verliert den Zugriff auf {label(dialog)} für diesen Zeitraum. Laufende Sitzungen werden beendet.
    </ConfirmChange>}
  </>
}

function GrantEditor({user,close,saved}:{user:User,close:()=>void,saved:()=>void}) {
  const action = useAction()
  const [defaults] = useState(() => {
    const now = new Date()
    return {patient:null, starts:berlinTime(now), ends:berlinTime(new Date(now.getTime()+8*3600000))}
  })
  const {register,handleSubmit,watch,setValue,formState:{isDirty,errors}} = useForm({
    defaultValues:defaults, resolver:zodResolver(grantForm),
  })
  const {cancel,edited,warning} = useFormDialog(action,isDirty,close)
  return <Modal title="Freigabe erteilen" onClose={cancel} className="settings-dialog settings-member">
    <Form layout="grid" inert={action.busy} noValidate onChange={edited} onSubmitCapture={edited}
      onSubmit={handleSubmit(values=>action.run(async()=>{
        await api(path(user)+'/grants','POST',values)
        saved()
      }))}>
      <div className="wide name"><Avatar name={user.name}/>{user.name}</div>
      <ScopePatientPicker patient={watch('patient') ?? undefined} pick={person=>{
        edited()
        setValue('patient',person ?? null,{shouldDirty:true,shouldValidate:true})
      }}/>
      {errors.patient && <div className="wide"><ErrorBox message={errors.patient.message}/></div>}
      <FormField label="Beginn" type="datetime-local" required {...register('starts')} error={errors.starts?.message}/>
      <FormField label="Ende" type="datetime-local" required {...register('ends')} error={errors.ends?.message}/>
      <small className="wide">Berliner Zeit. Die Freigabe umfasst diesen Patienten im Rahmen der vorhandenen Rollen und endet automatisch.</small>
      <ErrorBox message={warning}/>
      <Actions action={action} onClose={cancel} label="Freigabe erteilen"/>
    </Form>
  </Modal>
}
