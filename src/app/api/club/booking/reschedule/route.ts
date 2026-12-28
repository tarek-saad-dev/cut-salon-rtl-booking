import { NextRequest } from "next/server";
import {memberBookingAction} from "@/lib/club/memberBookingActionProxy";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(req:NextRequest){return memberBookingAction(req,"reschedule");}
