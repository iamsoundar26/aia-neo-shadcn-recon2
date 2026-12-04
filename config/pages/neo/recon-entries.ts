/**
 * What the 3-way recon created in AI Accountant, read from the workbook
 * "3way_recon_2026-06-01.xlsx": one sales entry per outlet (POS Controls) and
 * one per weekly Zomato payout (Zomato sheet). A line that does not tie out
 * needs review; the rest are created.
 *
 * DEV: GET /api/recon/runs/:id/entries.
 */
export type ReconEntry = {
  item: string;
  amount: number;
  status: "Created" | "Needs Review";
  note: string;
};

export const RECON_ENTRIES: ReconEntry[] = [
  {
    "item": "Aligarh New",
    "amount": 563962.75,
    "status": "Needs Review",
    "note": "Card ₹9,590; Cash ₹2,01,403; gyftr ₹2,826; Swiggy ₹84,177; UPI ₹1,83,790; Zomato ₹81,588.75. Tender total ₹5,63,374.75; sales less tender ₹588 to trace in the POS detail."
  },
  {
    "item": "Almora",
    "amount": 268789.85,
    "status": "Created",
    "note": "Card ₹11,137; Cash ₹33,607; gyftr ₹275; Swiggy ₹8,817; UPI ₹1,26,429; Zomato ₹88,524.85. Tender total ₹2,68,789.85; matches reported sales."
  },
  {
    "item": "Civil Lines Rudrapur",
    "amount": 142834.23,
    "status": "Needs Review",
    "note": "Card ₹163; Cash ₹13,074; gyftr ₹851; Swiggy ₹14,611; UPI ₹44,565; Zomato ₹69,315.23. Tender total ₹1,42,579.23; sales less tender ₹255 to trace in the POS detail."
  },
  {
    "item": "Pilibhit",
    "amount": 166022.71,
    "status": "Created",
    "note": "Card ₹3,832; Cash ₹35,187; gyftr ₹800; Swiggy ₹28,745; UPI ₹67,370; Zomato ₹30,088.71. Tender total ₹1,66,022.71; matches reported sales."
  },
  {
    "item": "Rampur",
    "amount": 216872.49,
    "status": "Created",
    "note": "Card ₹9,186; Cash ₹45,169; gyftr ₹1,200; Swiggy ₹22,893; UPI ₹71,751; Zomato ₹66,673.49. Tender total ₹2,16,872.49; matches reported sales."
  },
  {
    "item": "Ranipur road Haridwar",
    "amount": 458769.14,
    "status": "Needs Review",
    "note": "Card ₹18,058; Cash ₹1,28,615; gyftr ₹2,417; Swiggy ₹60,204; UPI ₹1,58,700; Zomato ₹90,365.14. Tender total ₹4,58,359.14; sales less tender ₹410 to trace in the POS detail."
  },
  {
    "item": "Roorkee",
    "amount": 412732.7,
    "status": "Needs Review",
    "note": "Card ₹21,619; Cash ₹65,290; gyftr ₹1,567; Swiggy ₹29,701; UPI ₹1,97,081; Zomato ₹97,364.70. Tender total ₹4,12,622.70; sales less tender ₹110 to trace in the POS detail."
  },
  {
    "item": "Vasant Vihar Dehradun",
    "amount": 311384.08,
    "status": "Needs Review",
    "note": "Card ₹19,114; Cash ₹36,723; gyftr ₹2,779; Swiggy ₹23,951; UPI ₹1,32,676; Zomato ₹95,870.08. Tender total ₹3,11,113.08; sales less tender ₹271 to trace in the POS detail."
  },
  {
    "item": "Zomato 01–07 Jun 2026",
    "amount": 31606.9,
    "status": "Created",
    "note": "73 orders; net order value ₹39,906.44, service fees ₹6,840.20, GST on fees ₹1,231.25, TCS ₹190.07, TDS ₹38.02. Net payout agrees with the calculated net."
  },
  {
    "item": "Zomato 08–14 Jun 2026",
    "amount": 24647.56,
    "status": "Created",
    "note": "59 orders; net order value ₹31,134.01, service fees ₹5,346.13, GST on fees ₹962.31, TCS ₹148.32, TDS ₹29.69. Net payout agrees with the calculated net."
  },
  {
    "item": "Zomato 15–21 Jun 2026",
    "amount": 25362.29,
    "status": "Needs Review",
    "note": "51 orders; net order value ₹32,527.49, service fees ₹5,429.96, GST on fees ₹977.37, TCS ₹151.02, TDS ₹30.20; other deductions ₹4.02; cancellation additions ₹235.94. Net payout agrees with the calculated net."
  },
  {
    "item": "Zomato 22–28 Jun 2026",
    "amount": 31164.53,
    "status": "Created",
    "note": "56 orders; net order value ₹39,338.55, service fees ₹6,736.56, GST on fees ₹1,212.62, TCS ₹187.32, TDS ₹37.52. Net payout agrees with the calculated net."
  },
  {
    "item": "Zomato 29 Jun–05 Jul 2026",
    "amount": 15524,
    "status": "Needs Review",
    "note": "36 orders; net order value ₹21,035.86, service fees ₹3,326.29, GST on fees ₹598.72, TCS ₹92.87, TDS ₹18.60; other deductions ₹379.88; cancellation additions ₹444.02. Payouts dated in July, kept open against June."
  }
];
