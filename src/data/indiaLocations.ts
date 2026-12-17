export interface IndianStateSeed {
  name: string;
  code: string;
  type: 'state' | 'union_territory';
  cities: string[];
}

export const INDIA_STATES_AND_CITIES: IndianStateSeed[] = [
  // Primary Home Market: Gujarat first for prominence, then alphabetical States & UTs
  {
    name: 'Gujarat',
    code: 'GJ',
    type: 'state',
    cities: [
      'Ahmedabad',
      'Surat',
      'Vadodara',
      'Gandhinagar',
      'Rajkot',
      'Bhavnagar',
      'Jamnagar',
      'Junagadh',
      'Anand',
      'Navsari',
      'Vapi',
      'Bharuch',
      'Morbi',
      'Mehsana',
    ],
  },
  { name: 'Andhra Pradesh', code: 'AP', type: 'state', cities: ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati'] },
  { name: 'Arunachal Pradesh', code: 'AR', type: 'state', cities: ['Itanagar', 'Naharlagun'] },
  { name: 'Assam', code: 'AS', type: 'state', cities: ['Guwahati', 'Silchar', 'Dibrugarh'] },
  { name: 'Bihar', code: 'BR', type: 'state', cities: ['Patna', 'Gaya', 'Muzaffarpur'] },
  { name: 'Chhattisgarh', code: 'CG', type: 'state', cities: ['Raipur', 'Bilaspur', 'Bhilai'] },
  { name: 'Goa', code: 'GA', type: 'state', cities: ['Panaji', 'Margao', 'Mapusa', 'Porvorim'] },
  { name: 'Haryana', code: 'HR', type: 'state', cities: ['Gurugram', 'Faridabad', 'Panchkula', 'Sonipat'] },
  { name: 'Himachal Pradesh', code: 'HP', type: 'state', cities: ['Shimla', 'Solan', 'Dharamshala'] },
  { name: 'Jharkhand', code: 'JH', type: 'state', cities: ['Ranchi', 'Jamshedpur', 'Dhanbad'] },
  { name: 'Karnataka', code: 'KA', type: 'state', cities: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'] },
  { name: 'Kerala', code: 'KL', type: 'state', cities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'] },
  { name: 'Madhya Pradesh', code: 'MP', type: 'state', cities: ['Indore', 'Bhopal', 'Gwalior', 'Jabalpur'] },
  {
    name: 'Maharashtra',
    code: 'MH',
    type: 'state',
    cities: ['Mumbai', 'Pune', 'Navi Mumbai', 'Thane', 'Nagpur', 'Nashik'],
  },
  { name: 'Manipur', code: 'MN', type: 'state', cities: ['Imphal'] },
  { name: 'Meghalaya', code: 'ML', type: 'state', cities: ['Shillong'] },
  { name: 'Mizoram', code: 'MZ', type: 'state', cities: ['Aizawl'] },
  { name: 'Nagaland', code: 'NL', type: 'state', cities: ['Kohima', 'Dimapur'] },
  { name: 'Odisha', code: 'OD', type: 'state', cities: ['Bhubaneswar', 'Cuttack', 'Puri'] },
  { name: 'Punjab', code: 'PB', type: 'state', cities: ['Mohali', 'Ludhiana', 'Amritsar', 'Jalandhar'] },
  { name: 'Rajasthan', code: 'RJ', type: 'state', cities: ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota'] },
  { name: 'Sikkim', code: 'SK', type: 'state', cities: ['Gangtok'] },
  { name: 'Tamil Nadu', code: 'TN', type: 'state', cities: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'] },
  { name: 'Telangana', code: 'TS', type: 'state', cities: ['Hyderabad', 'Warangal', 'Nizamabad'] },
  { name: 'Tripura', code: 'TR', type: 'state', cities: ['Agartala'] },
  { name: 'Uttar Pradesh', code: 'UP', type: 'state', cities: ['Noida', 'Greater Noida', 'Lucknow', 'Kanpur', 'Ghaziabad'] },
  { name: 'Uttarakhand', code: 'UK', type: 'state', cities: ['Dehradun', 'Haridwar', 'Rishikesh'] },
  { name: 'West Bengal', code: 'WB', type: 'state', cities: ['Kolkata', 'Siliguri', 'Howrah', 'Durgapur'] },

  // Union Territories (8)
  { name: 'Andaman and Nicobar Islands', code: 'AN', type: 'union_territory', cities: ['Port Blair'] },
  { name: 'Chandigarh', code: 'CH', type: 'union_territory', cities: ['Chandigarh'] },
  {
    name: 'Dadra and Nagar Haveli and Daman and Diu',
    code: 'DN',
    type: 'union_territory',
    cities: ['Daman', 'Silvassa', 'Diu'],
  },
  { name: 'Delhi (NCT)', code: 'DL', type: 'union_territory', cities: ['New Delhi', 'South Delhi', 'Dwarka'] },
  { name: 'Jammu and Kashmir', code: 'JK', type: 'union_territory', cities: ['Srinagar', 'Jammu'] },
  { name: 'Ladakh', code: 'LA', type: 'union_territory', cities: ['Leh', 'Kargil'] },
  { name: 'Lakshadweep', code: 'LD', type: 'union_territory', cities: ['Kavaratti'] },
  { name: 'Puducherry', code: 'PY', type: 'union_territory', cities: ['Puducherry', 'Karaikal'] },
];

export function normalizeLocationKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}
