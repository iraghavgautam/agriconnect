import { prisma } from '../src/lib/db';

async function main() {
  console.log('Clearing database...');
  await prisma.inquiry.deleteMany({});
  await prisma.listing.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.priceHistory.deleteMany({});

  console.log('Seeding Users (Farmers & Buyers)...');
  // Seeding Farmers
  const farmer1 = await prisma.user.create({
    data: {
      name: 'Ramesh Patel',
      phone: '9876543210',
      role: 'FARMER',
      district: 'Nashik',
      state: 'Maharashtra',
      verified: true,
    },
  });

  const farmer2 = await prisma.user.create({
    data: {
      name: 'Sunita Devi',
      phone: '9876543211',
      role: 'FARMER',
      district: 'Karnal',
      state: 'Haryana',
      verified: true,
    },
  });

  const farmer3 = await prisma.user.create({
    data: {
      name: 'Amit Singh',
      phone: '9876543212',
      role: 'FARMER',
      district: 'Shimla',
      state: 'Himachal Pradesh',
      verified: false, // unverified to demonstrate badge differences
    },
  });

  // Seeding Buyers
  const buyer1 = await prisma.user.create({
    data: {
      name: 'Golden Spoon Restaurant',
      phone: '8765432100',
      role: 'BUYER',
      district: 'Nashik',
      state: 'Maharashtra',
      verified: true,
    },
  });

  const buyer2 = await prisma.user.create({
    data: {
      name: 'IIT Hostel Canteen',
      phone: '8765432101',
      role: 'BUYER',
      district: 'Karnal',
      state: 'Haryana',
      verified: true,
    },
  });

  console.log('Seeding Price History...');
  // Seed price history for Tomatoes, Wheat, Rice, Potatoes
  const crops = ['Tomatoes', 'Wheat', 'Rice', 'Potatoes', 'Onions'];
  const districts = ['Nashik', 'Karnal', 'Shimla', 'Indore'];
  const basePrices: Record<string, number> = {
    Tomatoes: 30,
    Wheat: 22,
    Rice: 45,
    Potatoes: 18,
    Onions: 25,
  };

  const priceHistoryData = [];
  const today = new Date();
  
  // Create 15 days of historical data for each crop-district pair
  for (let i = 15; i >= 0; i--) {
    const dateObj = new Date(today);
    dateObj.setDate(today.getDate() - i);
    const dateStr = dateObj.toISOString().split('T')[0];

    for (const crop of crops) {
      for (const district of districts) {
        // Add minor random fluctuation
        const randomFactor = 0.85 + Math.random() * 0.3; // between -15% and +15%
        const base = basePrices[crop];
        const avgPrice = Math.round(base * randomFactor * 10) / 10;
        
        priceHistoryData.push({
          cropName: crop,
          district,
          date: dateStr,
          avgPricePerUnit: avgPrice,
        });
      }
    }
  }

  // Bulk insert price history
  for (const item of priceHistoryData) {
    await prisma.priceHistory.create({ data: item });
  }

  console.log('Seeding Listings...');
  // Seed sample listings
  const listing1 = await prisma.listing.create({
    data: {
      farmerId: farmer1.id,
      cropName: 'Tomatoes',
      quantity: 500,
      unit: 'kg',
      askingPricePerUnit: 32, // market is around 30
      qualityGrade: 'A',
      qualityConfidence: 94.2,
      marketPriceLow: 28.5,
      marketPriceHigh: 34.0,
      status: 'ACTIVE',
      imageUrls: '/images/mock-tomatoes.jpg',
    },
  });

  await prisma.listing.create({
    data: {
      farmerId: farmer2.id,
      cropName: 'Wheat',
      quantity: 5,
      unit: 'tons',
      askingPricePerUnit: 23500, // per ton
      qualityGrade: 'A',
      qualityConfidence: 97.8,
      marketPriceLow: 21000,
      marketPriceHigh: 24000,
      status: 'ACTIVE',
      imageUrls: '/images/mock-wheat.jpg',
    },
  });

  const listing3 = await prisma.listing.create({
    data: {
      farmerId: farmer3.id,
      cropName: 'Potatoes',
      quantity: 1200,
      unit: 'kg',
      askingPricePerUnit: 19,
      qualityGrade: 'B',
      qualityConfidence: 86.5,
      marketPriceLow: 16.0,
      marketPriceHigh: 20.0,
      status: 'ACTIVE',
      imageUrls: '/images/mock-potatoes.jpg',
    },
  });

  await prisma.listing.create({
    data: {
      farmerId: farmer1.id,
      cropName: 'Onions',
      quantity: 800,
      unit: 'kg',
      askingPricePerUnit: 24,
      qualityGrade: 'C',
      qualityConfidence: 79.1,
      marketPriceLow: 22.0,
      marketPriceHigh: 27.0,
      status: 'ACTIVE',
      imageUrls: '/images/mock-onions.jpg',
    },
  });

  console.log('Seeding Inquiries...');
  await prisma.inquiry.create({
    data: {
      listingId: listing1.id,
      buyerId: buyer1.id,
      message: 'Interested in buying the entire 500kg batch. Is delivery included to Nashik city center?',
      status: 'PENDING',
    },
  });

  await prisma.inquiry.create({
    data: {
      listingId: listing3.id,
      buyerId: buyer2.id,
      message: 'Hello, looking for potato bulk order for the canteen. Can you provide 1000kg?',
      status: 'CONTACTED',
    },
  });

  console.log('Database Seeding Complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // DB clean up if needed
  });
