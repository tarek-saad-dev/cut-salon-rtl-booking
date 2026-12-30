import { describe, expect, it } from 'vitest';
import { localizedClubLabel, localizedRewardName, localizedClubTierName } from './clubLanguage';

const canonical = [
  [
    "نقاط من زيارة",
    "Coins earned from a visit"
  ],
  [
    "إضافة نقاط",
    "Coins added"
  ],
  [
    "خصم نقاط",
    "Coins deducted"
  ],
  [
    "عكس فاتورة",
    "Invoice reversed"
  ],
  [
    "استبدال مكافأة",
    "Reward redeemed"
  ],
  [
    "شراء مكافأة",
    "Reward purchased"
  ],
  [
    "مكافأة إحالة",
    "Referral reward"
  ],
  [
    "مكافأة شجرة الإحالة",
    "Referral tree reward"
  ],
  [
    "سحب مكافأة شجرة",
    "Referral tree reward reversal"
  ],
  [
    "حركة نقاط",
    "Coin activity"
  ],
  [
    "مكافأة CUT CLUB",
    "CUT CLUB reward"
  ],
  [
    "خصم 20% على حلاقة الشعر",
    "20% off a haircut"
  ],
  [
    "خصم 20% على الشعر والدقن",
    "20% off hair and beard"
  ],
  [
    "خصم 25% على الشعر والدقن",
    "25% off hair and beard"
  ],
  [
    "خصم 50% على حلاقة الشعر",
    "50% off a haircut"
  ],
  [
    "خصم 50% على الشعر والدقن",
    "50% off hair and beard"
  ],
  [
    "شعر ودقن مجانًا",
    "Free hair and beard"
  ],
  [
    "خصم 30% على بروتين أرجان أونكس شعر قصير",
    "30% off short-hair Argan Onix protein"
  ],
  [
    "خصم 50% على بروتين أرجان أونكس شعر قصير",
    "50% off short-hair Argan Onix protein"
  ],
  [
    "بروتين أرجان أونكس شعر قصير مجانًا",
    "Free short-hair Argan Onix protein"
  ],
  [
    "خصم 20% على الفيد",
    "20% off a fade"
  ],
  [
    "خصم 50% على الفيد",
    "50% off a fade"
  ],
  [
    "بروتين مجانًا",
    "Free protein"
  ],
  [
    "افتح الصندوق بالكوينز، وكل مرة بتكسب خصم أو خدمة.",
    "Open with coins. Every box wins a discount or service."
  ],
  [
    "جايزة من صندوق المفاجأة",
    "Mystery box prize"
  ],
  [
    "الفيد",
    "Fade"
  ],
  [
    "شعر ودقن",
    "Hair and beard"
  ],
  [
    "بروتين أرجان أونكس شعر قصير",
    "Short-hair Argan Onix protein"
  ]
] as const;
describe('CUT CLUB canonical server labels', () => {
  it.each(canonical)('translates %s without altering Arabic', (ar,en) => {
    expect(localizedClubLabel('en',ar)).toBe(en);
    expect(localizedClubLabel('ar',ar)).toBe(ar);
  });
  it('preserves unknown labels and prefers an explicit English name', () => {
    const custom='مكافأة مخصصة للعميل';
    expect(localizedClubLabel('en',custom)).toBe(custom);
    expect(localizedClubLabel('en','constructor')).toBe('constructor');
    expect(localizedRewardName('en',{ nameAr:custom,nameEn:' Custom reward ' })).toBe('Custom reward');
  });
});

it('localizes fixed tier codes in both directions without changing unknown owner labels',()=>{
  expect(localizedClubTierName('ar','GUEST','Guest')).toBe('ضيف');
  expect(localizedClubTierName('en','SILVER','فضي')).toBe('Silver');
  expect(localizedClubTierName('ar','GOLD','Gold')).toBe('ذهبي');
  expect(localizedClubTierName('en','CUSTOM','نص صاحب المحتوى')).toBe('نص صاحب المحتوى');
  expect(localizedClubLabel('en','صالحة 30 يوم')).toBe('Valid for 30 days');
});
