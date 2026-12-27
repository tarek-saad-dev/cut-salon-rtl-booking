'use client';
import type { ComponentPropsWithoutRef } from 'react';
import { useClubLanguage } from './clubLanguage';
export function ClubText({ ar,en }: {ar:string;en:string}) { const {t}=useClubLanguage();return <>{t(ar,en)}</>; }
export function ClubLocalizedMain(props: ComponentPropsWithoutRef<'main'>) { const {dir,lang}=useClubLanguage();return <main {...props} dir={dir} lang={lang}/>; }
export function ClubLocalizedSection(props: ComponentPropsWithoutRef<'section'>) { const {dir,lang}=useClubLanguage();return <section {...props} dir={dir} lang={lang}/>; }
