import { useState, useEffect, useCallback, useRef } from 'react';
import type { CalendarEvent, EventFormData, RecurringEditType } from '../types/calendar.types';
import { calendarService } from '../services/calendarService';
import { useAuth } from './useAuth';
import { useToast } from '../context/ToastContext';
const message = (error: unknown, fallback: string): string => {
  const msg = (error as {response?:{data?:{message?:unknown}}})?.response?.data?.message;
  return typeof msg === 'string' ? msg : fallback;
};
export const useCalendar = (courseId?: string) => {
  const [events,setEvents] = useState<CalendarEvent[]>([]);
  const [loading,setLoading] = useState(true);
  const [selectedDate,setSelectedDate] = useState(new Date());
  const {user}=useAuth();
  const {showToast}=useToast();
  const toastRef=useRef(showToast); toastRef.current=showToast;
  const requestId=useRef(0);
  const busy=useRef(false);
  const fetchEvents=useCallback(async ():Promise<boolean>=>{
    const id=++requestId.current;
    if(!user?.id){setEvents([]);setLoading(false);return false;}
    try {
      const rows=courseId?await calendarService.getEventsByCourse(courseId):await calendarService.getAllEvents();
      if(id===requestId.current)setEvents(rows);
      return true;
    }catch(error){if(id===requestId.current)toastRef.current(message(error,'Could not load schedule.'),'error');return false;}
    finally{if(id===requestId.current)setLoading(false);}
  },[user?.id,user?.role,courseId]);
  useEffect(()=>{setEvents([]);setLoading(true);void fetchEvents();return()=>{requestId.current++;};},[fetchEvents]);
  const mutate=useCallback(async (action:()=>Promise<unknown>,success:string):Promise<boolean>=>{
    if(busy.current)return false;
    busy.current=true;
    try{await action();const refreshed=await fetchEvents();toastRef.current(refreshed?success:success+' — refresh the schedule to see changes.',refreshed?'success':'warning');return true;}
    catch(error){toastRef.current(message(error,'Schedule operation failed.'),'error');return false;}
    finally{busy.current=false;}
  },[fetchEvents]);
  return {events,loading,selectedDate,setSelectedDate,
    createEvent:(data:EventFormData)=>mutate(()=>calendarService.createEvent(data),'Event created successfully'),
    updateEvent:(id:string,data:Partial<EventFormData>)=>mutate(()=>calendarService.updateEvent(id,data),'Event updated successfully'),
    deleteEvent:(id:string)=>mutate(()=>calendarService.deleteEvent(id),'Event deleted successfully'),
    updateRecurringEvent:(id:string,data:Partial<EventFormData>,scope:RecurringEditType,date?:string)=>mutate(()=>calendarService.updateRecurringEvent(id,data,scope,date||events.find(e=>e.id===id)?.date||''),'Recurring event updated successfully'),
    deleteRecurringEvent:(id:string,scope:RecurringEditType,date?:string)=>mutate(()=>calendarService.deleteRecurringEvent(id,scope,date||events.find(e=>e.id===id)?.date||''),'Recurring event deleted successfully'),
    refreshEvents:fetchEvents,
    isRecurringEvent:(id:string)=>!!events.find(e=>e.id===id)?.isRecurring,
  };
};
