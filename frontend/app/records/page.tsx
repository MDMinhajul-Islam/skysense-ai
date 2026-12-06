"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Eye, FileClock, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { LocationSearch } from "@/components/location-search";
import { Badge, Button, ErrorState, LoadingState, SectionHeading, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import type { Location, WeatherRecord } from "@/lib/types";

const formats=["json","csv","xml","md","xlsx","pdf"] as const;
const today=new Date().toISOString().slice(0,10);
const monthAgo=new Date(Date.now()-29*86400000).toISOString().slice(0,10);

export default function RecordsPage(){
  const queryClient=useQueryClient();
  const toast=useToast();
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState("");
  const [sort,setSort]=useState("-created_at");
  const [creating,setCreating]=useState(false);
  const [location,setLocation]=useState<Location|null>(null);
  const [title,setTitle]=useState("");
  const [startDate,setStartDate]=useState(monthAgo);
  const [endDate,setEndDate]=useState(today);
  const [selected,setSelected]=useState<WeatherRecord|null>(null);
  const [editing,setEditing]=useState<WeatherRecord|null>(null);
  const [deleting,setDeleting]=useState<WeatherRecord|null>(null);
  const [exporting,setExporting]=useState<string|null>(null);

  const records=useQuery({queryKey:["records",page,search,sort],queryFn:()=>api.records({page,pageSize:8,search,sort})});
  const totalPages=Math.max(1,Math.ceil((records.data?.total??0)/8));

  const create=useMutation({mutationFn:()=>api.createRecord({location:location!,start_date:startDate,end_date:endDate,title:title||undefined}),onSuccess:()=>{toast("Weather record created");setCreating(false);setLocation(null);setTitle("");setPage(1);queryClient.invalidateQueries({queryKey:["records"]})},onError:(error:Error)=>toast(error.message,"warn")});
  const update=useMutation({mutationFn:(record:WeatherRecord)=>api.updateRecord(record.id,{title:record.title,notes:record.notes,start_date:record.start_date,end_date:record.end_date}),onSuccess:()=>{toast("Record refreshed with current provider data");setEditing(null);queryClient.invalidateQueries({queryKey:["records"]})},onError:(error:Error)=>toast(error.message,"warn")});
  const remove=useMutation({mutationFn:(record:WeatherRecord)=>api.deleteRecord(record.id),onSuccess:()=>{toast("Record deleted");setDeleting(null);setSelected(null);queryClient.invalidateQueries({queryKey:["records"]})},onError:(error:Error)=>toast(error.message,"warn")});

  const rows=useMemo(()=>records.data?.items??[],[records.data?.items]);
  const summary=useMemo(()=>({total:records.data?.total??0,locations:new Set(rows.map(row=>row.location_name)).size,last:rows[0]?.updated_at}),[records.data?.total,rows]);
  const exportRecord=async(record:WeatherRecord,format:string)=>{setExporting(null);try{const {blob,filename}=await api.downloadRecord(record.id,format);const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);toast(`${format.toUpperCase()} export downloaded`)}catch(error){toast(error instanceof Error?error.message:"Export failed","warn")}};

  return <div className="page records-page">
    <h1 className="sr-only">Weather records</h1>
    <SectionHeading eyebrow="Historical workspace" title="Weather records" description="Build, refresh, inspect, and export trustworthy historical weather datasets." action={<Button onClick={()=>setCreating(true)}><Plus/>New record</Button>}/>

    <section className="record-stats" aria-label="Record summary">
      <article><span>Saved records</span><strong>{summary.total}</strong><small>Across your guest workspace</small></article>
      <article><span>Visible locations</span><strong>{summary.locations}</strong><small>In this page of results</small></article>
      <article><span>Last refreshed</span><strong>{summary.last?new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric"}).format(new Date(summary.last)):"—"}</strong><small>Open-Meteo archive data</small></article>
    </section>

    <section className="data-panel">
      <div className="table-toolbar">
        <label className="table-search"><Search/><span className="sr-only">Search records</span><input value={search} onChange={event=>{setSearch(event.target.value);setPage(1)}} placeholder="Search title or location"/></label>
        <label className="compact-field"><span>Sort by</span><select value={sort} onChange={event=>{setSort(event.target.value);setPage(1)}}><option value="-created_at">Newest created</option><option value="created_at">Oldest created</option><option value="-updated_at">Recently updated</option><option value="updated_at">Least recently updated</option></select></label>
      </div>

      {records.isPending?<LoadingState label="Loading your weather records"/>:records.isError?<ErrorState message={(records.error as Error).message} onRetry={()=>records.refetch()}/>:rows.length===0?<div className="empty-state"><FileClock/><h2>{search?"No matching records":"No weather records yet"}</h2><p>{search?"Try a broader search phrase.":"Create a historical dataset to make comparisons and exports easier."}</p>{!search&&<Button onClick={()=>setCreating(true)}><Plus/>Create first record</Button>}</div>:<>
        <div className="records-table-wrap"><table className="records-table"><thead><tr><th>Record</th><th>Range</th><th>Source</th><th>Status</th><th>Updated</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{rows.map(record=><tr key={record.id}>
          <td><button className="record-link" onClick={()=>setSelected(record)}><strong>{record.title}</strong><span>{record.location_name}{record.country_code?` · ${record.country_code}`:""}</span></button></td>
          <td><strong>{formatDate(record.start_date)}</strong><span>to {formatDate(record.end_date)}</span></td>
          <td><strong>{record.provider}</strong><span>{record.data_type.replaceAll("_"," ")}</span></td>
          <td><Badge tone="good">{record.status}</Badge></td>
          <td><strong>{formatDate(record.updated_at)}</strong><span>{new Intl.DateTimeFormat(undefined,{hour:"numeric",minute:"2-digit"}).format(new Date(record.updated_at))}</span></td>
          <td><div className="row-actions"><button onClick={()=>setSelected(record)} aria-label={`View ${record.title}`}><Eye/></button><button onClick={()=>setEditing({...record})} aria-label={`Edit ${record.title}`}><Pencil/></button><div className="export-menu"><button onClick={()=>setExporting(exporting===record.id?null:record.id)} aria-label={`Export ${record.title}`}><Download/></button>{exporting===record.id&&<div className="menu-popover">{formats.map(format=><button key={format} onClick={()=>exportRecord(record,format)}>{format.toUpperCase()}</button>)}</div>}</div><button className="danger-icon" onClick={()=>setDeleting(record)} aria-label={`Delete ${record.title}`}><Trash2/></button></div></td>
        </tr>)}</tbody></table></div>
        <div className="pagination"><p>Showing {(page-1)*8+1}–{Math.min(page*8,records.data!.total)} of {records.data!.total}</p><div><Button variant="secondary" size="sm" disabled={page===1} onClick={()=>setPage(value=>value-1)}><ChevronLeft/>Previous</Button><span>Page {page} of {totalPages}</span><Button variant="secondary" size="sm" disabled={page>=totalPages} onClick={()=>setPage(value=>value+1)}>Next<ChevronRight/></Button></div></div>
      </>}
    </section>

    {creating&&<Modal title="Create historical record" onClose={()=>setCreating(false)}><form className="record-editor" onSubmit={event=>{event.preventDefault();if(location)create.mutate()}}><label>Record title<input value={title} onChange={event=>setTitle(event.target.value)} maxLength={120} placeholder="Dhaka monthly review"/></label><div><span className="field-label">Location</span><LocationSearch onSelect={setLocation}/>{location&&<p className="selected-location">Selected: <strong>{location.name}</strong> · {location.latitude.toFixed(2)}, {location.longitude.toFixed(2)}</p>}</div><div className="form-grid"><label>Start date<input required type="date" value={startDate} max={endDate} onChange={event=>setStartDate(event.target.value)}/></label><label>End date<input required type="date" value={endDate} min={startDate} max={today} onChange={event=>setEndDate(event.target.value)}/></label></div><p className="form-note">Historical ranges may span up to 366 days. Data is fetched from the configured archive provider.</p><div className="modal-actions"><Button type="button" variant="ghost" onClick={()=>setCreating(false)}>Cancel</Button><Button type="submit" disabled={!location||create.isPending}>{create.isPending?<RefreshCw className="spin"/>:<Plus/>}{create.isPending?"Fetching data…":"Create record"}</Button></div></form></Modal>}

    {selected&&<aside className="detail-drawer" aria-label="Record details"><div className="drawer-head"><div><p className="eyebrow">Record details</p><h2>{selected.title}</h2></div><button onClick={()=>setSelected(null)} aria-label="Close details"><X/></button></div><div className="drawer-location"><span>{selected.location_name}</span><strong>{selected.latitude.toFixed(3)}°, {selected.longitude.toFixed(3)}°</strong></div><dl className="detail-list"><div><dt>Date range</dt><dd>{formatDate(selected.start_date)} — {formatDate(selected.end_date)}</dd></div><div><dt>Provider</dt><dd>{selected.provider}</dd></div><div><dt>Data type</dt><dd>{selected.data_type.replaceAll("_"," ")}</dd></div><div><dt>Fetched</dt><dd>{new Date(selected.fetched_at).toLocaleString()}</dd></div><div><dt>Timezone</dt><dd>{selected.timezone}</dd></div></dl>{selected.notes&&<div className="drawer-notes"><span>Notes</span><p>{selected.notes}</p></div>}<div className="drawer-actions"><Button variant="secondary" onClick={()=>setEditing({...selected})}><Pencil/>Edit & refresh</Button><div className="export-buttons">{formats.map(format=><button key={format} onClick={()=>exportRecord(selected,format)}>{format}</button>)}</div></div></aside>}

    {editing&&<Modal title="Edit and refresh record" onClose={()=>setEditing(null)}><form className="record-editor" onSubmit={event=>{event.preventDefault();update.mutate(editing)}}><label>Title<input value={editing.title} onChange={event=>setEditing({...editing,title:event.target.value})} maxLength={120}/></label><div className="form-grid"><label>Start date<input type="date" value={editing.start_date} max={editing.end_date} onChange={event=>setEditing({...editing,start_date:event.target.value})}/></label><label>End date<input type="date" value={editing.end_date} min={editing.start_date} max={today} onChange={event=>setEditing({...editing,end_date:event.target.value})}/></label></div><label>Notes<textarea value={editing.notes??""} onChange={event=>setEditing({...editing,notes:event.target.value})} maxLength={2000} rows={5} placeholder="Add context for this dataset"/></label><p className="form-note">Saving re-fetches the archive range so this record stays aligned with its source.</p><div className="modal-actions"><Button type="button" variant="ghost" onClick={()=>setEditing(null)}>Cancel</Button><Button type="submit" disabled={update.isPending}><RefreshCw className={update.isPending?"spin":""}/>{update.isPending?"Refreshing…":"Save & refresh"}</Button></div></form></Modal>}

    {deleting&&<Modal title="Delete this record?" onClose={()=>setDeleting(null)} compact><div className="confirm-copy"><Trash2/><p><strong>{deleting.title}</strong> and its stored historical dataset will be permanently removed.</p></div><div className="modal-actions"><Button variant="ghost" onClick={()=>setDeleting(null)}>Keep record</Button><Button variant="danger" disabled={remove.isPending} onClick={()=>remove.mutate(deleting)}>{remove.isPending?"Deleting…":"Delete record"}</Button></div></Modal>}
  </div>;
}

function Modal({title,onClose,children,compact=false}:{title:string;onClose:()=>void;children:React.ReactNode;compact?:boolean}){return <div className="modal-backdrop" role="presentation" onMouseDown={event=>{if(event.currentTarget===event.target)onClose()}}><section className={`modal-card ${compact?"compact":""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><h2 id="modal-title">{title}</h2><button onClick={onClose} aria-label="Close dialog"><X/></button></header>{children}</section></div>}
function formatDate(value:string){return new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",year:"numeric"}).format(new Date(value.length===10?`${value}T12:00:00`:value))}
