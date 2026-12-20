/**
 * Marathi names for the API taxonomy, keyed by the API's slugs. The API (GET /api/config) stays the source
 * of truth for which districts, categories and sub-trades exist; an unknown slug falls back to the API name.
 * NEEDS REVIEW by a native Marathi speaker.
 */
export const districtMr: Record<string, string> = {
  ahilyanagar: 'अहिल्यानगर', akola: 'अकोला', amravati: 'अमरावती', beed: 'बीड', bhandara: 'भंडारा', buldhana: 'बुलढाणा',
  chandrapur: 'चंद्रपूर', 'chhatrapati-sambhajinagar': 'छत्रपती संभाजीनगर', dharashiv: 'धाराशिव', dhule: 'धुळे', gadchiroli: 'गडचिरोली',
  gondia: 'गोंदिया', hingoli: 'हिंगोली', jalgaon: 'जळगाव', jalna: 'जालना', kolhapur: 'कोल्हापूर', latur: 'लातूर',
  'mumbai-city': 'मुंबई शहर', 'mumbai-suburban': 'मुंबई उपनगर', nagpur: 'नागपूर', nanded: 'नांदेड', nandurbar: 'नंदुरबार',
  nashik: 'नाशिक', palghar: 'पालघर', parbhani: 'परभणी', pune: 'पुणे', raigad: 'रायगड', ratnagiri: 'रत्नागिरी', sangli: 'सांगली',
  satara: 'सातारा', sindhudurg: 'सिंधुदुर्ग', solapur: 'सोलापूर', thane: 'ठाणे', wardha: 'वर्धा', washim: 'वाशिम', yavatmal: 'यवतमाळ',
};

export const categoryMr: Record<string, string> = {
  civil: 'स्थापत्य व पायाभूत सुविधा', transport: 'वाहतूक', electrical: 'विद्युत', plumbing: 'प्लंबिंग',
  facilities: 'सुविधा व्यवस्थापन', agriculture: 'कृषी', it: 'माहिती तंत्रज्ञान', supply: 'पुरवठा',
};

export const subTradeMr: Record<string, string> = {
  roads: 'रस्ते', buildings: 'इमारती', water: 'पाणीपुरवठा', 'heavy-fleet': 'अवजड वाहने', power: 'वीज', solar: 'सौर ऊर्जा',
  hvac: 'HVAC (वातानुकूलन)', maintenance: 'देखभाल', 'it-surveillance': 'IT / देखरेख यंत्रणा', 'goods-supply': 'वस्तू पुरवठा',
};

export const portalMr: Record<string, string> = { 'dev-fixture': 'नमुना माहिती', gem: 'GeM', railway: 'रेल्वे (IREPS)', eproc: 'महाराष्ट्र ई-निविदा' };
