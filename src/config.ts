import { L } from './services/dataService';

/** Official organisation contact details. Payment numbers are configured by an administrator in Firestore. */
export const ORG = {
  name: 'Feni Youth Club',
  short: 'FYC',
  phone: '+880 1328-791850',
  email: 'official.fyc2021@gmail.com',
  address: L('ফেনী, বাংলাদেশ', 'Feni, Bangladesh'),
  /** bKash / Nagad number that receives exam fees. */
  paymentNumber: '',
  facebook: '',
};
