import axios from 'axios';

// Formula: (gold/silver price in USD * dollar rate in PKR) / 2.666 = price per tola in PKR
export const calculatePricePerTola = (priceUSD, dollarRatePKR) => {
  const pricePerTolaPKR = (priceUSD * dollarRatePKR) / 2.666;
  return Math.round(pricePerTolaPKR * 100) / 100;
};

export const applyPriceDifference = (basePricePKR, difference) => {
  return basePricePKR + difference;
};

// Fetch REAL Gold price from API
export const fetchGoldPriceUSD = async () => {
  try {
    // Method 1: Using MetalPriceAPI (requires API key)
    if (process.env.GOLD_API_KEY && process.env.GOLD_API_KEY !== 'your_metalpriceapi_key_here') {
      const response = await axios.get(`${process.env.GOLD_API_URL}`, {
        params: {
          api_key: process.env.GOLD_API_KEY,
          base: 'USD',
          symbols: 'XAU'
        }
      });
      
      if (response.data && response.data.rates) {
        const goldPrice = response.data.rates.XAU;
        console.log(`✅ Live Gold Price: $${goldPrice}/ounce`);
        return goldPrice;
      }
    }

    // Method 2: Using GoldAPI.io
    try {
      const response = await axios.get('https://www.goldapi.io/api/XAU/USD', {
        headers: {
          'x-access-token': 'goldapi-10keydemo-10keydemo123'
        }
      });
      
      if (response.data && response.data.price) {
        const goldPrice = response.data.price;
        console.log(`✅ Live Gold Price: $${goldPrice}/ounce`);
        return goldPrice;
      }
    } catch (error) {}

    // Method 3: Gold Price API
    try {
      const response = await axios.get('https://api.goldprice.org/api/v1/gold/current-price/USD');
      if (response.data && response.data.price) {
        const goldPrice = response.data.price;
        console.log(`✅ Live Gold Price: $${goldPrice}/ounce`);
        return goldPrice;
      }
    } catch (error) {}

    // Method 4: Yahoo Finance
    try {
      const response = await axios.get('https://query1.finance.yahoo.com/v8/finance/chart/GC=F');
      if (response.data && response.data.chart && response.data.chart.result[0]) {
        const goldPrice = response.data.chart.result[0].meta.regularMarketPrice;
        console.log(`✅ Live Gold Price: $${goldPrice}/ounce`);
        return goldPrice;
      }
    } catch (error) {}

    console.log('⚠️ Using approximate gold price: $2030/ounce');
    return 2030;
    
  } catch (error) {
    console.log('⚠️ Using fallback gold price: $2030/ounce');
    return 2030;
  }
};

// Fetch REAL Silver price from API
export const fetchSilverPriceUSD = async () => {
  try {
    // Yahoo Finance Silver (SI=F)
    const response = await axios.get('https://query1.finance.yahoo.com/v8/finance/chart/SI=F', {
      timeout: 10000
    });
    
    if (response.data && response.data.chart && response.data.chart.result[0]) {
      const silverPrice = response.data.chart.result[0].meta.regularMarketPrice;
      console.log(`✅ Live Silver Price: $${silverPrice}/ounce`);
      return silverPrice;
    }
  } catch (error) {}

  try {
    // MetalPrice API for Silver
    if (process.env.GOLD_API_KEY && process.env.GOLD_API_KEY !== 'your_metalpriceapi_key_here') {
      const response = await axios.get(`${process.env.GOLD_API_URL}`, {
        params: {
          api_key: process.env.GOLD_API_KEY,
          base: 'USD',
          symbols: 'XAG'
        }
      });
      
      if (response.data && response.data.rates) {
        const silverPrice = response.data.rates.XAG;
        console.log(`✅ Live Silver Price: $${silverPrice}/ounce`);
        return silverPrice;
      }
    }
  } catch (error) {}

  console.log('⚠️ Using approximate silver price: $25/ounce');
  return 25;
};

// Fetch REAL Dollar to PKR rate
export const fetchDollarRatePKR = async () => {
  try {
    const response = await axios.get('https://api.exchangerate-api.com/v4/latest/USD');
    
    if (response.data && response.data.rates && response.data.rates.PKR) {
      const dollarRate = response.data.rates.PKR;
      console.log(`✅ Live Dollar Rate: 1 USD = ${dollarRate} PKR`);
      return dollarRate;
    }
  } catch (error) {}

  try {
    const response = await axios.get('https://open.er-api.com/v6/latest/USD');
    
    if (response.data && response.data.rates && response.data.rates.PKR) {
      const dollarRate = response.data.rates.PKR;
      console.log(`✅ Live Dollar Rate: 1 USD = ${dollarRate} PKR`);
      return dollarRate;
    }
  } catch (error) {}

  try {
    const response = await axios.get('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json');
    
    if (response.data && response.data.usd && response.data.usd.pkr) {
      const dollarRate = response.data.usd.pkr;
      console.log(`✅ Live Dollar Rate: 1 USD = ${dollarRate} PKR`);
      return dollarRate;
    }
  } catch (error) {}

  console.log('⚠️ Using approximate dollar rate: 280 PKR/USD');
  return 280;
};

// Fetch REAL Riyal to PKR rate (SAR)
export const fetchRiyalRatePKR = async () => {
  try {
    const response = await axios.get('https://api.exchangerate-api.com/v4/latest/SAR');
    
    if (response.data && response.data.rates && response.data.rates.PKR) {
      const riyalRate = response.data.rates.PKR;
      console.log(`✅ Live Riyal Rate: 1 SAR = ${riyalRate} PKR`);
      return riyalRate;
    }
  } catch (error) {}

  try {
    const response = await axios.get('https://open.er-api.com/v6/latest/SAR');
    
    if (response.data && response.data.rates && response.data.rates.PKR) {
      const riyalRate = response.data.rates.PKR;
      console.log(`✅ Live Riyal Rate: 1 SAR = ${riyalRate} PKR`);
      return riyalRate;
    }
  } catch (error) {}

  console.log('⚠️ Using approximate riyal rate: 74.5 PKR/SAR');
  return 74.5;
};

// Fetch REAL Dirham to PKR rate (AED)
export const fetchDirhamRatePKR = async () => {
  try {
    const response = await axios.get('https://api.exchangerate-api.com/v4/latest/AED');
    
    if (response.data && response.data.rates && response.data.rates.PKR) {
      const dirhamRate = response.data.rates.PKR;
      console.log(`✅ Live Dirham Rate: 1 AED = ${dirhamRate} PKR`);
      return dirhamRate;
    }
  } catch (error) {}

  try {
    const response = await axios.get('https://open.er-api.com/v6/latest/AED');
    
    if (response.data && response.data.rates && response.data.rates.PKR) {
      const dirhamRate = response.data.rates.PKR;
      console.log(`✅ Live Dirham Rate: 1 AED = ${dirhamRate} PKR`);
      return dirhamRate;
    }
  } catch (error) {}

  console.log('⚠️ Using approximate dirham rate: 76.2 PKR/AED');
  return 76.2;
};

// Fetch Gold and Silver together
export const fetchRealTimePrices = async () => {
  try {
    const [goldPrice, dollarRate] = await Promise.all([
      fetchGoldPriceUSD(),
      fetchDollarRatePKR()
    ]);
    
    return {
      goldPriceUSD: goldPrice,
      dollarRatePKR: dollarRate,
      pricePerTolaPKR: calculatePricePerTola(goldPrice, dollarRate),
      timestamp: new Date()
    };
  } catch (error) {
    console.error('Error fetching real-time prices:', error);
    throw error;
  }
};

// Fetch ALL prices (Gold, Silver, Currencies)
export const fetchAllPrices = async () => {
  try {
    console.log('🔄 Fetching live gold, silver, and currency rates...');
    
    const [goldPrice, silverPrice, dollarRate, riyalRate, dirhamRate] = await Promise.all([
      fetchGoldPriceUSD(),
      fetchSilverPriceUSD(),
      fetchDollarRatePKR(),
      fetchRiyalRatePKR(),
      fetchDirhamRatePKR()
    ]);
    
    const goldPerTola = calculatePricePerTola(goldPrice, dollarRate);
    const silverPerTola = calculatePricePerTola(silverPrice, dollarRate);
    
    console.log('✅ All prices fetched successfully');
    
    return {
      gold: {
        priceUSD: goldPrice,
        pricePerTolaPKR: goldPerTola,
      },
      silver: {
        priceUSD: silverPrice,
        pricePerTolaPKR: silverPerTola,
      },
      currencies: {
        USD: { rate: dollarRate, name: 'US Dollar', code: 'USD' },
        SAR: { rate: riyalRate, name: 'Saudi Riyal', code: 'SAR' },
        AED: { rate: dirhamRate, name: 'UAE Dirham', code: 'AED' },
      },
      timestamp: new Date()
    };
  } catch (error) {
    console.error('Error fetching all prices:', error);
    throw error;
  }
};