/**
 * Seeds India-only reference geography: states/UTs, cities and colleges.
 *
 * Idempotent: states and cities insert with ON CONFLICT DO NOTHING against
 * their unique indexes, colleges use a NOT EXISTS guard, so the script is
 * safe to run repeatedly. All entries are real Indian places and
 * institutions; nothing here is invented sample data.
 *
 * Usage: npm run db:seed
 */
import { readFileSync } from "node:fs";
import postgres from "postgres";

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const raw = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const match = raw.match(/^DATABASE_URL=(.*)$/m);
  if (!match) {
    throw new Error("DATABASE_URL not found in .env.local");
  }
  return match[1].trim().replace(/^["']|["']$/g, "");
}

/** 28 states and 8 union territories with their ISO-style codes. */
const STATES = [
  ["AP", "Andhra Pradesh"],
  ["AR", "Arunachal Pradesh"],
  ["AS", "Assam"],
  ["BR", "Bihar"],
  ["CT", "Chhattisgarh"],
  ["GA", "Goa"],
  ["GJ", "Gujarat"],
  ["HR", "Haryana"],
  ["HP", "Himachal Pradesh"],
  ["JH", "Jharkhand"],
  ["KA", "Karnataka"],
  ["KL", "Kerala"],
  ["MP", "Madhya Pradesh"],
  ["MH", "Maharashtra"],
  ["MN", "Manipur"],
  ["ML", "Meghalaya"],
  ["MZ", "Mizoram"],
  ["NL", "Nagaland"],
  ["OD", "Odisha"],
  ["PB", "Punjab"],
  ["RJ", "Rajasthan"],
  ["SK", "Sikkim"],
  ["TN", "Tamil Nadu"],
  ["TG", "Telangana"],
  ["TR", "Tripura"],
  ["UP", "Uttar Pradesh"],
  ["UK", "Uttarakhand"],
  ["WB", "West Bengal"],
  ["AN", "Andaman and Nicobar Islands"],
  ["CH", "Chandigarh"],
  ["DN", "Dadra and Nagar Haveli and Daman and Diu"],
  ["DL", "Delhi"],
  ["JK", "Jammu and Kashmir"],
  ["LA", "Ladakh"],
  ["LD", "Lakshadweep"],
  ["PY", "Puducherry"],
];

/** [state code, city] pairs, focused on education and technology hubs. */
const CITIES = [
  ["MH", "Mumbai"],
  ["MH", "Pune"],
  ["MH", "Nagpur"],
  ["KA", "Bengaluru"],
  ["KA", "Mysuru"],
  ["KA", "Mangaluru"],
  ["KA", "Dharwad"],
  ["KA", "Manipal"],
  ["TN", "Chennai"],
  ["TN", "Coimbatore"],
  ["TN", "Madurai"],
  ["TN", "Tiruchirappalli"],
  ["TN", "Vellore"],
  ["TG", "Hyderabad"],
  ["TG", "Warangal"],
  ["DL", "New Delhi"],
  ["UP", "Kanpur"],
  ["UP", "Lucknow"],
  ["UP", "Varanasi"],
  ["UP", "Prayagraj"],
  ["UP", "Noida"],
  ["WB", "Kolkata"],
  ["WB", "Kharagpur"],
  ["WB", "Durgapur"],
  ["GJ", "Ahmedabad"],
  ["GJ", "Surat"],
  ["GJ", "Gandhinagar"],
  ["RJ", "Jaipur"],
  ["RJ", "Jodhpur"],
  ["RJ", "Pilani"],
  ["HR", "Gurugram"],
  ["HR", "Kurukshetra"],
  ["PB", "Ludhiana"],
  ["PB", "Amritsar"],
  ["PB", "Jalandhar"],
  ["PB", "Patiala"],
  ["PB", "Ropar"],
  ["PB", "Phagwara"],
  ["MP", "Bhopal"],
  ["MP", "Indore"],
  ["AP", "Visakhapatnam"],
  ["AP", "Vijayawada"],
  ["AP", "Tirupati"],
  ["KL", "Thiruvananthapuram"],
  ["KL", "Kochi"],
  ["KL", "Kozhikode"],
  ["KL", "Palakkad"],
  ["OD", "Bhubaneswar"],
  ["OD", "Rourkela"],
  ["BR", "Patna"],
  ["JH", "Ranchi"],
  ["JH", "Jamshedpur"],
  ["JH", "Dhanbad"],
  ["CT", "Raipur"],
  ["CT", "Bhilai"],
  ["AS", "Guwahati"],
  ["AS", "Silchar"],
  ["HP", "Shimla"],
  ["HP", "Hamirpur"],
  ["HP", "Mandi"],
  ["UK", "Dehradun"],
  ["UK", "Roorkee"],
  ["GA", "Panaji"],
  ["GA", "Ponda"],
  ["CH", "Chandigarh"],
  ["JK", "Srinagar"],
  ["JK", "Jammu"],
  ["PY", "Puducherry"],
  ["TR", "Agartala"],
  ["MN", "Imphal"],
  ["ML", "Shillong"],
  ["NL", "Kohima"],
  ["MZ", "Aizawl"],
  ["AR", "Itanagar"],
  ["SK", "Gangtok"],
  ["LA", "Leh"],
];

/** [city, college] pairs; every institution is real and city-mapped. */
const COLLEGES = [
  ["Mumbai", "IIT Bombay"],
  ["Mumbai", "Institute of Chemical Technology Mumbai"],
  ["Pune", "COEP Technological University"],
  ["Nagpur", "Visvesvaraya National Institute of Technology"],
  ["Bengaluru", "Indian Institute of Science"],
  ["Bengaluru", "IIIT Bangalore"],
  ["Bengaluru", "RV College of Engineering"],
  ["Bengaluru", "BMS College of Engineering"],
  ["Bengaluru", "PES University"],
  ["Bengaluru", "Christ University"],
  ["Mysuru", "Sri Jayachamarajendra College of Engineering"],
  ["Mangaluru", "National Institute of Technology Karnataka"],
  ["Dharwad", "Indian Institute of Technology Dharwad"],
  ["Manipal", "Manipal Institute of Technology"],
  ["Chennai", "IIT Madras"],
  ["Chennai", "Anna University"],
  ["Chennai", "SRM Institute of Science and Technology"],
  ["Coimbatore", "Amrita Vishwa Vidyapeetham"],
  ["Coimbatore", "PSG College of Technology"],
  ["Madurai", "Thiagarajar College of Engineering"],
  ["Tiruchirappalli", "National Institute of Technology Tiruchirappalli"],
  ["Vellore", "Vellore Institute of Technology"],
  ["Hyderabad", "IIT Hyderabad"],
  ["Hyderabad", "IIIT Hyderabad"],
  ["Warangal", "National Institute of Technology Warangal"],
  ["New Delhi", "IIT Delhi"],
  ["New Delhi", "IIIT Delhi"],
  ["New Delhi", "Delhi Technological University"],
  ["New Delhi", "Jamia Millia Islamia"],
  ["New Delhi", "Netaji Subhas University of Technology"],
  ["Kanpur", "IIT Kanpur"],
  ["Lucknow", "Indian Institute of Information Technology Lucknow"],
  ["Varanasi", "IIT BHU Varanasi"],
  ["Prayagraj", "Motilal Nehru National Institute of Technology"],
  ["Prayagraj", "IIIT Allahabad"],
  ["Noida", "Amity University"],
  ["Kolkata", "Jadavpur University"],
  ["Kharagpur", "IIT Kharagpur"],
  ["Ahmedabad", "Nirma University"],
  ["Surat", "Sardar Vallabhbhai National Institute of Technology"],
  ["Gandhinagar", "IIT Gandhinagar"],
  [
    "Gandhinagar",
    "Dhirubhai Ambani Institute of Information and Communication Technology",
  ],
  ["Jaipur", "Malaviya National Institute of Technology Jaipur"],
  ["Jodhpur", "IIT Jodhpur"],
  ["Pilani", "BITS Pilani"],
  ["Kurukshetra", "National Institute of Technology Kurukshetra"],
  ["Amritsar", "Guru Nanak Dev University"],
  [
    "Jalandhar",
    "Dr B R Ambedkar National Institute of Technology Jalandhar",
  ],
  ["Patiala", "Thapar Institute of Engineering and Technology"],
  ["Ropar", "IIT Ropar"],
  ["Phagwara", "Lovely Professional University"],
  ["Bhopal", "Maulana Azad National Institute of Technology"],
  ["Indore", "IIT Indore"],
  ["Visakhapatnam", "Andhra University"],
  ["Vijayawada", "VIT-AP University"],
  ["Tirupati", "IIT Tirupati"],
  ["Tirupati", "Sri Venkateswara University"],
  ["Thiruvananthapuram", "College of Engineering Trivandrum"],
  ["Kochi", "Cochin University of Science and Technology"],
  ["Kozhikode", "National Institute of Technology Calicut"],
  ["Palakkad", "IIT Palakkad"],
  ["Bhubaneswar", "IIIT Bhubaneswar"],
  ["Bhubaneswar", "KIIT"],
  ["Rourkela", "National Institute of Technology Rourkela"],
  ["Patna", "IIT Patna"],
  ["Ranchi", "Birla Institute of Technology Mesra"],
  ["Jamshedpur", "National Institute of Technology Jamshedpur"],
  ["Dhanbad", "IIT ISM Dhanbad"],
  ["Raipur", "National Institute of Technology Raipur"],
  ["Bhilai", "IIT Bhilai"],
  ["Guwahati", "IIT Guwahati"],
  ["Silchar", "National Institute of Technology Silchar"],
  ["Hamirpur", "National Institute of Technology Hamirpur"],
  ["Mandi", "IIT Mandi"],
  ["Roorkee", "IIT Roorkee"],
  ["Panaji", "Goa University"],
  ["Ponda", "IIT Goa"],
  ["Chandigarh", "Panjab University"],
  ["Chandigarh", "Punjab Engineering College"],
  ["Srinagar", "National Institute of Technology Srinagar"],
  ["Jammu", "IIT Jammu"],
  ["Puducherry", "Puducherry Technological University"],
  ["Agartala", "National Institute of Technology Agartala"],
  ["Imphal", "National Institute of Technology Manipur"],
  ["Shillong", "National Institute of Technology Meghalaya"],
  ["Kohima", "National Institute of Technology Nagaland"],
  ["Aizawl", "National Institute of Technology Mizoram"],
  ["Itanagar", "North Eastern Regional Institute of Science and Technology"],
  ["Gangtok", "Sikkim Manipal Institute of Technology"],
];

const url = loadDatabaseUrl();
const sql = postgres(url, {
  max: 1,
  ...(url.includes("sslmode=require") ? { ssl: "require" } : {}),
});

try {
  const [{ tables }] = await sql`
    SELECT count(*)::int AS tables
    FROM information_schema.tables
    WHERE table_schema = 'public'
  `;
  console.log(`Public tables in database: ${tables}`);

  for (const [code, name] of STATES) {
    await sql`INSERT INTO states_or_uts (code, name)
      VALUES (${code}, ${name})
      ON CONFLICT DO NOTHING`;
  }

  for (const [stateCode, name] of CITIES) {
    await sql`INSERT INTO cities (state_id, name)
      SELECT id, ${name} FROM states_or_uts WHERE code = ${stateCode}
      ON CONFLICT DO NOTHING`;
  }

  for (const [cityName, name] of COLLEGES) {
    await sql`INSERT INTO colleges (state_id, city_id, name)
      SELECT c.state_id, c.id, ${name}
      FROM cities c
      WHERE c.name = ${cityName}
        AND NOT EXISTS (SELECT 1 FROM colleges x WHERE x.name = ${name})`;
  }

  const [{ states }] =
    await sql`SELECT count(*)::int AS states FROM states_or_uts`;
  const [{ cities }] = await sql`SELECT count(*)::int AS cities FROM cities`;
  const [{ colleges }] =
    await sql`SELECT count(*)::int AS colleges FROM colleges`;

  console.log(
    `Geography in database: ${states} states/UTs, ${cities} cities, ${colleges} colleges.`,
  );
} finally {
  await sql.end({ timeout: 5 });
}
