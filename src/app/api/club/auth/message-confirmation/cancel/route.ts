import {NextRequest} from 'next/server';
import {actualMessageConfirmationHandlers} from '@/lib/club/messageConfirmationBff';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const POST=(req:NextRequest)=>actualMessageConfirmationHandlers.cancel(req);
