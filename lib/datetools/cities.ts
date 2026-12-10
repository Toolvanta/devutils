// Compact world city + abbreviation alias table (~400 entries) mapping to canonical IANA zones.

export type CityAlias = {
  city: string;
  region: string;
  zone: string;
  aliases?: string[];
};

export const CITY_ALIASES: CityAlias[] = [
  // Pakistan (Asia/Karachi)
  { city: "Karachi", region: "Pakistan", zone: "Asia/Karachi", aliases: ["khi", "pk", "pkt", "pst"] },
  { city: "Lahore", region: "Pakistan", zone: "Asia/Karachi", aliases: ["lhe"] },
  { city: "Islamabad", region: "Pakistan", zone: "Asia/Karachi", aliases: ["isb"] },
  { city: "Rawalpindi", region: "Pakistan", zone: "Asia/Karachi", aliases: ["pindi"] },
  { city: "Faisalabad", region: "Pakistan", zone: "Asia/Karachi", aliases: ["lyallpur"] },
  { city: "Multan", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Peshawar", region: "Pakistan", zone: "Asia/Karachi", aliases: ["pew"] },
  { city: "Quetta", region: "Pakistan", zone: "Asia/Karachi", aliases: ["uet"] },
  { city: "Sialkot", region: "Pakistan", zone: "Asia/Karachi", aliases: ["skt"] },
  { city: "Gujranwala", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Hyderabad", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Abbottabad", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Bahawalpur", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Sukkur", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Sargodha", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Sahiwal", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Mardan", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Gujrat", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Larkana", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Sheikhupura", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Jhang", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Rahim Yar Khan", region: "Pakistan", zone: "Asia/Karachi", aliases: ["ryk"] },
  { city: "Dera Ghazi Khan", region: "Pakistan", zone: "Asia/Karachi", aliases: ["dg khan"] },
  { city: "Mirpur", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Muzaffarabad", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Gilgit", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Skardu", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Gwadar", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Swat", region: "Pakistan", zone: "Asia/Karachi", aliases: ["mingora"] },
  { city: "Chitral", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Nawabshah", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Kasur", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Okara", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Wah Cantt", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Jhelum", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Chakwal", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Attock", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Dera Ismail Khan", region: "Pakistan", zone: "Asia/Karachi", aliases: ["di khan"] },
  { city: "Kohat", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Bannu", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Turbat", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Khuzdar", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Mansehra", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Haripur", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Mirpur Khas", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Vehari", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Bahawalnagar", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Khanewal", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Mandi Bahauddin", region: "Pakistan", zone: "Asia/Karachi" },
  { city: "Hafizabad", region: "Pakistan", zone: "Asia/Karachi" },

  // Middle East & Gulf
  { city: "Dubai", region: "UAE", zone: "Asia/Dubai", aliases: ["dxb", "uae", "gst"] },
  { city: "Abu Dhabi", region: "UAE", zone: "Asia/Dubai", aliases: ["auh"] },
  { city: "Sharjah", region: "UAE", zone: "Asia/Dubai" },
  { city: "Ajman", region: "UAE", zone: "Asia/Dubai" },
  { city: "Riyadh", region: "Saudi Arabia", zone: "Asia/Riyadh", aliases: ["ruh", "ksa", "saudi"] },
  { city: "Jeddah", region: "Saudi Arabia", zone: "Asia/Riyadh", aliases: ["jed"] },
  { city: "Makkah", region: "Saudi Arabia", zone: "Asia/Riyadh", aliases: ["mecca"] },
  { city: "Madinah", region: "Saudi Arabia", zone: "Asia/Riyadh", aliases: ["medina"] },
  { city: "Dammam", region: "Saudi Arabia", zone: "Asia/Riyadh" },
  { city: "Doha", region: "Qatar", zone: "Asia/Qatar", aliases: ["doh", "qatar"] },
  { city: "Kuwait City", region: "Kuwait", zone: "Asia/Kuwait", aliases: ["kwi"] },
  { city: "Manama", region: "Bahrain", zone: "Asia/Bahrain", aliases: ["bah"] },
  { city: "Muscat", region: "Oman", zone: "Asia/Muscat", aliases: ["mct"] },
  { city: "Amman", region: "Jordan", zone: "Asia/Amman" },
  { city: "Beirut", region: "Lebanon", zone: "Asia/Beirut" },
  { city: "Baghdad", region: "Iraq", zone: "Asia/Baghdad" },
  { city: "Tehran", region: "Iran", zone: "Asia/Tehran", aliases: ["irst"] },
  { city: "Jerusalem", region: "Israel", zone: "Asia/Jerusalem" },
  { city: "Tel Aviv", region: "Israel", zone: "Asia/Jerusalem", aliases: ["tlv"] },
  { city: "Sanaa", region: "Yemen", zone: "Asia/Aden" },
  { city: "Damascus", region: "Syria", zone: "Asia/Damascus" },

  // South Asia
  { city: "Delhi", region: "India", zone: "Asia/Kolkata", aliases: ["new delhi", "del", "ist"] },
  { city: "Mumbai", region: "India", zone: "Asia/Kolkata", aliases: ["bombay", "bom"] },
  { city: "Bengaluru", region: "India", zone: "Asia/Kolkata", aliases: ["bangalore", "blr"] },
  { city: "Chennai", region: "India", zone: "Asia/Kolkata", aliases: ["madras", "maa"] },
  { city: "Kolkata", region: "India", zone: "Asia/Kolkata", aliases: ["calcutta", "ccu"] },
  { city: "Hyderabad", region: "India", zone: "Asia/Kolkata", aliases: ["hyd"] },
  { city: "Pune", region: "India", zone: "Asia/Kolkata" },
  { city: "Ahmedabad", region: "India", zone: "Asia/Kolkata" },
  { city: "Jaipur", region: "India", zone: "Asia/Kolkata" },
  { city: "Kochi", region: "India", zone: "Asia/Kolkata" },
  { city: "Chandigarh", region: "India", zone: "Asia/Kolkata" },
  { city: "Lucknow", region: "India", zone: "Asia/Kolkata" },
  { city: "Dhaka", region: "Bangladesh", zone: "Asia/Dhaka", aliases: ["dac", "bst"] },
  { city: "Chittagong", region: "Bangladesh", zone: "Asia/Dhaka" },
  { city: "Colombo", region: "Sri Lanka", zone: "Asia/Colombo" },
  { city: "Kathmandu", region: "Nepal", zone: "Asia/Kathmandu", aliases: ["ktm", "npt"] },
  { city: "Thimphu", region: "Bhutan", zone: "Asia/Thimphu" },
  { city: "Male", region: "Maldives", zone: "Indian/Maldives" },
  { city: "Kabul", region: "Afghanistan", zone: "Asia/Kabul" },

  // East & Southeast Asia
  { city: "Tokyo", region: "Japan", zone: "Asia/Tokyo", aliases: ["tyo", "jst"] },
  { city: "Osaka", region: "Japan", zone: "Asia/Tokyo" },
  { city: "Kyoto", region: "Japan", zone: "Asia/Tokyo" },
  { city: "Yokohama", region: "Japan", zone: "Asia/Tokyo" },
  { city: "Sapporo", region: "Japan", zone: "Asia/Tokyo" },
  { city: "Seoul", region: "South Korea", zone: "Asia/Seoul", aliases: ["icn", "kst"] },
  { city: "Busan", region: "South Korea", zone: "Asia/Seoul" },
  { city: "Beijing", region: "China", zone: "Asia/Shanghai", aliases: ["peking", "pek", "cst-cn"] },
  { city: "Shanghai", region: "China", zone: "Asia/Shanghai", aliases: ["sha", "pvg"] },
  { city: "Shenzhen", region: "China", zone: "Asia/Shanghai" },
  { city: "Guangzhou", region: "China", zone: "Asia/Shanghai" },
  { city: "Chengdu", region: "China", zone: "Asia/Shanghai" },
  { city: "Hong Kong", region: "Hong Kong", zone: "Asia/Hong_Kong", aliases: ["hkg", "hk", "hkt"] },
  { city: "Taipei", region: "Taiwan", zone: "Asia/Taipei", aliases: ["tpe"] },
  { city: "Macau", region: "Macau", zone: "Asia/Macau" },
  { city: "Singapore", region: "Singapore", zone: "Asia/Singapore", aliases: ["sin", "sg", "sgt"] },
  { city: "Kuala Lumpur", region: "Malaysia", zone: "Asia/Kuala_Lumpur", aliases: ["kl", "kul", "myt"] },
  { city: "Penang", region: "Malaysia", zone: "Asia/Kuala_Lumpur" },
  { city: "Bangkok", region: "Thailand", zone: "Asia/Bangkok", aliases: ["bkk", "ict"] },
  { city: "Chiang Mai", region: "Thailand", zone: "Asia/Bangkok" },
  { city: "Phuket", region: "Thailand", zone: "Asia/Bangkok" },
  { city: "Jakarta", region: "Indonesia", zone: "Asia/Jakarta", aliases: ["cgk", "wib"] },
  { city: "Bali", region: "Indonesia", zone: "Asia/Makassar", aliases: ["denpasar"] },
  { city: "Surabaya", region: "Indonesia", zone: "Asia/Jakarta" },
  { city: "Manila", region: "Philippines", zone: "Asia/Manila", aliases: ["mnl", "pht"] },
  { city: "Cebu", region: "Philippines", zone: "Asia/Manila" },
  { city: "Ho Chi Minh City", region: "Vietnam", zone: "Asia/Ho_Chi_Minh", aliases: ["saigon", "sgn"] },
  { city: "Hanoi", region: "Vietnam", zone: "Asia/Bangkok", aliases: ["han"] },
  { city: "Phnom Penh", region: "Cambodia", zone: "Asia/Phnom_Penh" },
  { city: "Vientiane", region: "Laos", zone: "Asia/Vientiane" },
  { city: "Yangon", region: "Myanmar", zone: "Asia/Yangon", aliases: ["rangoon"] },
  { city: "Ulaanbaatar", region: "Mongolia", zone: "Asia/Ulaanbaatar" },

  // Central & North Asia
  { city: "Tashkent", region: "Uzbekistan", zone: "Asia/Tashkent" },
  { city: "Almaty", region: "Kazakhstan", zone: "Asia/Almaty" },
  { city: "Astana", region: "Kazakhstan", zone: "Asia/Almaty" },
  { city: "Bishkek", region: "Kyrgyzstan", zone: "Asia/Bishkek" },
  { city: "Dushanbe", region: "Tajikistan", zone: "Asia/Dushanbe" },
  { city: "Ashgabat", region: "Turkmenistan", zone: "Asia/Ashgabat" },
  { city: "Baku", region: "Azerbaijan", zone: "Asia/Baku" },
  { city: "Tbilisi", region: "Georgia", zone: "Asia/Tbilisi" },
  { city: "Yerevan", region: "Armenia", zone: "Asia/Yerevan" },
  { city: "Novosibirsk", region: "Russia", zone: "Asia/Novosibirsk" },
  { city: "Yekaterinburg", region: "Russia", zone: "Asia/Yekaterinburg" },
  { city: "Vladivostok", region: "Russia", zone: "Asia/Vladivostok" },

  // Europe
  { city: "London", region: "UK", zone: "Europe/London", aliases: ["lon", "lhr", "uk", "gmt", "bst"] },
  { city: "Manchester", region: "UK", zone: "Europe/London", aliases: ["man"] },
  { city: "Birmingham", region: "UK", zone: "Europe/London" },
  { city: "Edinburgh", region: "UK", zone: "Europe/London" },
  { city: "Glasgow", region: "UK", zone: "Europe/London" },
  { city: "Belfast", region: "UK", zone: "Europe/London" },
  { city: "Leeds", region: "UK", zone: "Europe/London" },
  { city: "Bristol", region: "UK", zone: "Europe/London" },
  { city: "Dublin", region: "Ireland", zone: "Europe/Dublin", aliases: ["dub"] },
  { city: "Paris", region: "France", zone: "Europe/Paris", aliases: ["cdg", "cet", "cest"] },
  { city: "Lyon", region: "France", zone: "Europe/Paris" },
  { city: "Marseille", region: "France", zone: "Europe/Paris" },
  { city: "Nice", region: "France", zone: "Europe/Paris" },
  { city: "Berlin", region: "Germany", zone: "Europe/Berlin", aliases: ["ber", "de"] },
  { city: "Munich", region: "Germany", zone: "Europe/Berlin", aliases: ["muc"] },
  { city: "Frankfurt", region: "Germany", zone: "Europe/Berlin", aliases: ["fra"] },
  { city: "Hamburg", region: "Germany", zone: "Europe/Berlin" },
  { city: "Cologne", region: "Germany", zone: "Europe/Berlin" },
  { city: "Stuttgart", region: "Germany", zone: "Europe/Berlin" },
  { city: "Amsterdam", region: "Netherlands", zone: "Europe/Amsterdam", aliases: ["ams"] },
  { city: "Rotterdam", region: "Netherlands", zone: "Europe/Amsterdam" },
  { city: "Brussels", region: "Belgium", zone: "Europe/Brussels", aliases: ["bru"] },
  { city: "Luxembourg", region: "Luxembourg", zone: "Europe/Luxembourg" },
  { city: "Zurich", region: "Switzerland", zone: "Europe/Zurich", aliases: ["zrh"] },
  { city: "Geneva", region: "Switzerland", zone: "Europe/Zurich", aliases: ["gva"] },
  { city: "Basel", region: "Switzerland", zone: "Europe/Zurich" },
  { city: "Vienna", region: "Austria", zone: "Europe/Vienna", aliases: ["vie"] },
  { city: "Madrid", region: "Spain", zone: "Europe/Madrid", aliases: ["mad"] },
  { city: "Barcelona", region: "Spain", zone: "Europe/Madrid", aliases: ["bcn"] },
  { city: "Valencia", region: "Spain", zone: "Europe/Madrid" },
  { city: "Seville", region: "Spain", zone: "Europe/Madrid" },
  { city: "Lisbon", region: "Portugal", zone: "Europe/Lisbon", aliases: ["lis", "wet"] },
  { city: "Porto", region: "Portugal", zone: "Europe/Lisbon" },
  { city: "Rome", region: "Italy", zone: "Europe/Rome", aliases: ["fco"] },
  { city: "Milan", region: "Italy", zone: "Europe/Rome", aliases: ["mxp"] },
  { city: "Naples", region: "Italy", zone: "Europe/Rome" },
  { city: "Turin", region: "Italy", zone: "Europe/Rome" },
  { city: "Stockholm", region: "Sweden", zone: "Europe/Stockholm", aliases: ["arn"] },
  { city: "Gothenburg", region: "Sweden", zone: "Europe/Stockholm" },
  { city: "Oslo", region: "Norway", zone: "Europe/Oslo", aliases: ["osl"] },
  { city: "Bergen", region: "Norway", zone: "Europe/Oslo" },
  { city: "Copenhagen", region: "Denmark", zone: "Europe/Copenhagen", aliases: ["cph"] },
  { city: "Helsinki", region: "Finland", zone: "Europe/Helsinki", aliases: ["hel", "eet"] },
  { city: "Warsaw", region: "Poland", zone: "Europe/Warsaw", aliases: ["waw"] },
  { city: "Krakow", region: "Poland", zone: "Europe/Warsaw" },
  { city: "Prague", region: "Czechia", zone: "Europe/Prague", aliases: ["prg"] },
  { city: "Budapest", region: "Hungary", zone: "Europe/Budapest", aliases: ["bud"] },
  { city: "Bucharest", region: "Romania", zone: "Europe/Bucharest", aliases: ["otp"] },
  { city: "Sofia", region: "Bulgaria", zone: "Europe/Sofia" },
  { city: "Athens", region: "Greece", zone: "Europe/Athens", aliases: ["ath"] },
  { city: "Istanbul", region: "Turkey", zone: "Europe/Istanbul", aliases: ["ist-tr", "trt"] },
  { city: "Ankara", region: "Turkey", zone: "Europe/Istanbul" },
  { city: "Izmir", region: "Turkey", zone: "Europe/Istanbul" },
  { city: "Kyiv", region: "Ukraine", zone: "Europe/Kyiv", aliases: ["kiev", "iev"] },
  { city: "Lviv", region: "Ukraine", zone: "Europe/Kyiv" },
  { city: "Moscow", region: "Russia", zone: "Europe/Moscow", aliases: ["mow", "svo", "msk"] },
  { city: "Saint Petersburg", region: "Russia", zone: "Europe/Moscow" },
  { city: "Minsk", region: "Belarus", zone: "Europe/Minsk" },
  { city: "Riga", region: "Latvia", zone: "Europe/Riga" },
  { city: "Tallinn", region: "Estonia", zone: "Europe/Tallinn" },
  { city: "Vilnius", region: "Lithuania", zone: "Europe/Vilnius" },
  { city: "Belgrade", region: "Serbia", zone: "Europe/Belgrade" },
  { city: "Zagreb", region: "Croatia", zone: "Europe/Zagreb" },
  { city: "Bratislava", region: "Slovakia", zone: "Europe/Bratislava" },
  { city: "Ljubljana", region: "Slovenia", zone: "Europe/Ljubljana" },
  { city: "Reykjavik", region: "Iceland", zone: "Atlantic/Reykjavik" },
  { city: "Valletta", region: "Malta", zone: "Europe/Malta" },
  { city: "Nicosia", region: "Cyprus", zone: "Asia/Nicosia" },

  // North America
  { city: "New York", region: "USA", zone: "America/New_York", aliases: ["nyc", "ny", "jfk", "est", "edt", "eastern"] },
  { city: "Boston", region: "USA", zone: "America/New_York", aliases: ["bos"] },
  { city: "Washington DC", region: "USA", zone: "America/New_York", aliases: ["dc", "iad"] },
  { city: "Philadelphia", region: "USA", zone: "America/New_York", aliases: ["phl"] },
  { city: "Atlanta", region: "USA", zone: "America/New_York", aliases: ["atl"] },
  { city: "Miami", region: "USA", zone: "America/New_York", aliases: ["mia"] },
  { city: "Orlando", region: "USA", zone: "America/New_York" },
  { city: "Charlotte", region: "USA", zone: "America/New_York" },
  { city: "Detroit", region: "USA", zone: "America/Detroit" },
  { city: "Chicago", region: "USA", zone: "America/Chicago", aliases: ["ord", "cst", "cdt", "central"] },
  { city: "Houston", region: "USA", zone: "America/Chicago", aliases: ["iah"] },
  { city: "Dallas", region: "USA", zone: "America/Chicago", aliases: ["dfw"] },
  { city: "Austin", region: "USA", zone: "America/Chicago", aliases: ["aus"] },
  { city: "San Antonio", region: "USA", zone: "America/Chicago" },
  { city: "Minneapolis", region: "USA", zone: "America/Chicago", aliases: ["msp"] },
  { city: "New Orleans", region: "USA", zone: "America/Chicago" },
  { city: "Nashville", region: "USA", zone: "America/Chicago" },
  { city: "Kansas City", region: "USA", zone: "America/Chicago" },
  { city: "Denver", region: "USA", zone: "America/Denver", aliases: ["den", "mst", "mdt", "mountain"] },
  { city: "Salt Lake City", region: "USA", zone: "America/Denver", aliases: ["slc"] },
  { city: "Albuquerque", region: "USA", zone: "America/Denver" },
  { city: "Phoenix", region: "USA", zone: "America/Phoenix", aliases: ["phx"] },
  { city: "Tucson", region: "USA", zone: "America/Phoenix" },
  { city: "Los Angeles", region: "USA", zone: "America/Los_Angeles", aliases: ["la", "lax", "pst", "pdt", "pacific"] },
  { city: "San Francisco", region: "USA", zone: "America/Los_Angeles", aliases: ["sf", "sfo", "silicon valley"] },
  { city: "San Jose", region: "USA", zone: "America/Los_Angeles", aliases: ["sjc"] },
  { city: "San Diego", region: "USA", zone: "America/Los_Angeles", aliases: ["san"] },
  { city: "Seattle", region: "USA", zone: "America/Los_Angeles", aliases: ["sea"] },
  { city: "Portland", region: "USA", zone: "America/Los_Angeles", aliases: ["pdx"] },
  { city: "Las Vegas", region: "USA", zone: "America/Los_Angeles", aliases: ["las"] },
  { city: "Sacramento", region: "USA", zone: "America/Los_Angeles" },
  { city: "Anchorage", region: "USA", zone: "America/Anchorage", aliases: ["akst"] },
  { city: "Honolulu", region: "USA", zone: "Pacific/Honolulu", aliases: ["hnl", "hst"] },
  { city: "Toronto", region: "Canada", zone: "America/Toronto", aliases: ["yyz"] },
  { city: "Ottawa", region: "Canada", zone: "America/Toronto", aliases: ["yow"] },
  { city: "Montreal", region: "Canada", zone: "America/Toronto", aliases: ["yul"] },
  { city: "Vancouver", region: "Canada", zone: "America/Vancouver", aliases: ["yvr"] },
  { city: "Calgary", region: "Canada", zone: "America/Edmonton", aliases: ["yyc"] },
  { city: "Edmonton", region: "Canada", zone: "America/Edmonton", aliases: ["yeg"] },
  { city: "Winnipeg", region: "Canada", zone: "America/Winnipeg" },
  { city: "Halifax", region: "Canada", zone: "America/Halifax", aliases: ["ast"] },
  { city: "St. John's", region: "Canada", zone: "America/St_Johns", aliases: ["nst"] },
  { city: "Mexico City", region: "Mexico", zone: "America/Mexico_City", aliases: ["mex", "cdmx"] },
  { city: "Guadalajara", region: "Mexico", zone: "America/Mexico_City" },
  { city: "Monterrey", region: "Mexico", zone: "America/Monterrey" },
  { city: "Cancun", region: "Mexico", zone: "America/Cancun" },
  { city: "Tijuana", region: "Mexico", zone: "America/Tijuana" },

  // Central, South America & Caribbean
  { city: "Havana", region: "Cuba", zone: "America/Havana" },
  { city: "Kingston", region: "Jamaica", zone: "America/Jamaica" },
  { city: "San Juan", region: "Puerto Rico", zone: "America/Puerto_Rico" },
  { city: "Santo Domingo", region: "Dominican Republic", zone: "America/Santo_Domingo" },
  { city: "Guatemala City", region: "Guatemala", zone: "America/Guatemala" },
  { city: "San Jose", region: "Costa Rica", zone: "America/Costa_Rica" },
  { city: "Panama City", region: "Panama", zone: "America/Panama" },
  { city: "Bogota", region: "Colombia", zone: "America/Bogota", aliases: ["bog"] },
  { city: "Medellin", region: "Colombia", zone: "America/Bogota" },
  { city: "Lima", region: "Peru", zone: "America/Lima", aliases: ["lim"] },
  { city: "Quito", region: "Ecuador", zone: "America/Guayaquil" },
  { city: "Caracas", region: "Venezuela", zone: "America/Caracas" },
  { city: "La Paz", region: "Bolivia", zone: "America/La_Paz" },
  { city: "Santiago", region: "Chile", zone: "America/Santiago", aliases: ["scl"] },
  { city: "Buenos Aires", region: "Argentina", zone: "America/Argentina/Buenos_Aires", aliases: ["bue", "eze"] },
  { city: "Cordoba", region: "Argentina", zone: "America/Argentina/Cordoba" },
  { city: "Montevideo", region: "Uruguay", zone: "America/Montevideo" },
  { city: "Asuncion", region: "Paraguay", zone: "America/Asuncion" },
  { city: "Sao Paulo", region: "Brazil", zone: "America/Sao_Paulo", aliases: ["gru", "brt"] },
  { city: "Rio de Janeiro", region: "Brazil", zone: "America/Sao_Paulo", aliases: ["gig"] },
  { city: "Brasilia", region: "Brazil", zone: "America/Sao_Paulo" },
  { city: "Manaus", region: "Brazil", zone: "America/Manaus" },

  // Africa
  { city: "Cairo", region: "Egypt", zone: "Africa/Cairo", aliases: ["cai"] },
  { city: "Alexandria", region: "Egypt", zone: "Africa/Cairo" },
  { city: "Casablanca", region: "Morocco", zone: "Africa/Casablanca", aliases: ["cmn"] },
  { city: "Rabat", region: "Morocco", zone: "Africa/Casablanca" },
  { city: "Tunis", region: "Tunisia", zone: "Africa/Tunis" },
  { city: "Algiers", region: "Algeria", zone: "Africa/Algiers" },
  { city: "Tripoli", region: "Libya", zone: "Africa/Tripoli" },
  { city: "Lagos", region: "Nigeria", zone: "Africa/Lagos", aliases: ["los", "wat"] },
  { city: "Abuja", region: "Nigeria", zone: "Africa/Lagos" },
  { city: "Accra", region: "Ghana", zone: "Africa/Accra" },
  { city: "Dakar", region: "Senegal", zone: "Africa/Dakar" },
  { city: "Abidjan", region: "Ivory Coast", zone: "Africa/Abidjan" },
  { city: "Nairobi", region: "Kenya", zone: "Africa/Nairobi", aliases: ["nbo", "eat"] },
  { city: "Addis Ababa", region: "Ethiopia", zone: "Africa/Addis_Ababa", aliases: ["add"] },
  { city: "Kampala", region: "Uganda", zone: "Africa/Kampala" },
  { city: "Dar es Salaam", region: "Tanzania", zone: "Africa/Dar_es_Salaam" },
  { city: "Kigali", region: "Rwanda", zone: "Africa/Kigali" },
  { city: "Khartoum", region: "Sudan", zone: "Africa/Khartoum" },
  { city: "Kinshasa", region: "DR Congo", zone: "Africa/Kinshasa" },
  { city: "Luanda", region: "Angola", zone: "Africa/Luanda" },
  { city: "Johannesburg", region: "South Africa", zone: "Africa/Johannesburg", aliases: ["jnb", "sast"] },
  { city: "Cape Town", region: "South Africa", zone: "Africa/Johannesburg", aliases: ["cpt"] },
  { city: "Durban", region: "South Africa", zone: "Africa/Johannesburg" },
  { city: "Harare", region: "Zimbabwe", zone: "Africa/Harare" },
  { city: "Lusaka", region: "Zambia", zone: "Africa/Lusaka" },
  { city: "Port Louis", region: "Mauritius", zone: "Indian/Mauritius" },

  // Oceania
  { city: "Sydney", region: "Australia", zone: "Australia/Sydney", aliases: ["syd", "aest", "aedt"] },
  { city: "Melbourne", region: "Australia", zone: "Australia/Melbourne", aliases: ["mel"] },
  { city: "Brisbane", region: "Australia", zone: "Australia/Brisbane", aliases: ["bne"] },
  { city: "Perth", region: "Australia", zone: "Australia/Perth", aliases: ["per", "awst"] },
  { city: "Adelaide", region: "Australia", zone: "Australia/Adelaide", aliases: ["adl", "acst"] },
  { city: "Darwin", region: "Australia", zone: "Australia/Darwin" },
  { city: "Hobart", region: "Australia", zone: "Australia/Hobart" },
  { city: "Canberra", region: "Australia", zone: "Australia/Sydney" },
  { city: "Auckland", region: "New Zealand", zone: "Pacific/Auckland", aliases: ["akl", "nzst", "nzdt"] },
  { city: "Wellington", region: "New Zealand", zone: "Pacific/Auckland", aliases: ["wlg"] },
  { city: "Christchurch", region: "New Zealand", zone: "Pacific/Auckland" },
  { city: "Chatham Islands", region: "New Zealand", zone: "Pacific/Chatham" },
  { city: "Suva", region: "Fiji", zone: "Pacific/Fiji" },
  { city: "Port Moresby", region: "Papua New Guinea", zone: "Pacific/Port_Moresby" },
  { city: "Apia", region: "Samoa", zone: "Pacific/Apia" },
  { city: "Nuku'alofa", region: "Tonga", zone: "Pacific/Tongatapu" },
  { city: "Guam", region: "Guam", zone: "Pacific/Guam" },

  // UTC & GMT offset shortcuts
  { city: "UTC (Coordinated Universal Time)", region: "Global", zone: "UTC", aliases: ["utc", "z", "zulu", "gmt+0", "gmt-0", "utc+0"] },
  { city: "GMT+1 (CET / WAT)", region: "Offset", zone: "Etc/GMT-1", aliases: ["gmt+1", "utc+1"] },
  { city: "GMT+2 (EET / SAST)", region: "Offset", zone: "Etc/GMT-2", aliases: ["gmt+2", "utc+2"] },
  { city: "GMT+3 (AST / EAT)", region: "Offset", zone: "Etc/GMT-3", aliases: ["gmt+3", "utc+3"] },
  { city: "GMT+4 (GST)", region: "Offset", zone: "Etc/GMT-4", aliases: ["gmt+4", "utc+4"] },
  { city: "GMT+5 (PKT — Pakistan Standard Time)", region: "Offset", zone: "Asia/Karachi", aliases: ["gmt+5", "utc+5", "pkt", "pst"] },
  { city: "GMT+5:30 (IST — India Standard Time)", region: "Offset", zone: "Asia/Kolkata", aliases: ["gmt+5:30", "utc+5:30", "ist"] },
  { city: "GMT+5:45 (NPT — Nepal Time)", region: "Offset", zone: "Asia/Kathmandu", aliases: ["gmt+5:45", "utc+5:45"] },
  { city: "GMT+6 (BST — Bangladesh)", region: "Offset", zone: "Asia/Dhaka", aliases: ["gmt+6", "utc+6"] },
  { city: "GMT+7 (ICT)", region: "Offset", zone: "Asia/Bangkok", aliases: ["gmt+7", "utc+7"] },
  { city: "GMT+8 (CST / SGT)", region: "Offset", zone: "Asia/Singapore", aliases: ["gmt+8", "utc+8"] },
  { city: "GMT+9 (JST / KST)", region: "Offset", zone: "Asia/Tokyo", aliases: ["gmt+9", "utc+9"] },
  { city: "GMT+10 (AEST)", region: "Offset", zone: "Australia/Brisbane", aliases: ["gmt+10", "utc+10"] },
  { city: "GMT-3 (BRT / ART)", region: "Offset", zone: "Etc/GMT+3", aliases: ["gmt-3", "utc-3"] },
  { city: "GMT-4 (AST / EDT)", region: "Offset", zone: "Etc/GMT+4", aliases: ["gmt-4", "utc-4"] },
  { city: "GMT-5 (EST / CDT)", region: "Offset", zone: "Etc/GMT+5", aliases: ["gmt-5", "utc-5"] },
  { city: "GMT-6 (CST / MDT)", region: "Offset", zone: "Etc/GMT+6", aliases: ["gmt-6", "utc-6"] },
  { city: "GMT-7 (MST / PDT)", region: "Offset", zone: "Etc/GMT+7", aliases: ["gmt-7", "utc-7"] },
  { city: "GMT-8 (PST)", region: "Offset", zone: "Etc/GMT+8", aliases: ["gmt-8", "utc-8"] },
];

export type ZoneSearchMatch = {
  zone: string;
  label: string;
  sublabel: string;
  score: number;
};

/**
 * Searches both city/abbreviation aliases and IANA zone identifiers.
 * Note: "PST" matches both Pakistan Standard Time and Pacific Standard Time so users see both clearly!
 */
export function searchZones(query: string, availableZones: string[], limit = 12): ZoneSearchMatch[] {
  const q = query.trim().toLowerCase();
  const availSet = new Set(availableZones);
  const byZone = new Map<string, ZoneSearchMatch>();

  if (!q) {
    // Return popular default cities when query is empty
    const defaults = [
      "Asia/Karachi",
      "Asia/Dubai",
      "Europe/London",
      "America/New_York",
      "America/Los_Angeles",
      "Asia/Riyadh",
      "Asia/Kolkata",
      "Asia/Singapore",
      "Asia/Tokyo",
      "Australia/Sydney",
      "UTC",
    ];
    return defaults
      .filter((z) => availSet.size === 0 || availSet.has(z))
      .map((z) => {
        const alias = CITY_ALIASES.find((c) => c.zone === z);
        return {
          zone: z,
          label: alias ? `${alias.city}, ${alias.region}` : z,
          sublabel: z,
          score: 100,
        };
      });
  }

  for (const item of CITY_ALIASES) {
    if (availSet.size > 0 && !availSet.has(item.zone) && item.zone !== "UTC") continue;
    const cityLow = item.city.toLowerCase();
    const regLow = item.region.toLowerCase();
    const zoneLow = item.zone.toLowerCase();
    const aliases = item.aliases ?? [];

    let score = 0;
    if (cityLow === q || aliases.includes(q)) score = 120;
    else if (cityLow.startsWith(q)) score = 100;
    else if (aliases.some((a) => a.startsWith(q))) score = 95;
    else if (cityLow.includes(q)) score = 80;
    else if (regLow.startsWith(q)) score = 70;
    else if (regLow.includes(q) || zoneLow.includes(q) || aliases.some((a) => a.includes(q))) score = 60;

    if (score > 0) {
      const key = `${item.zone}|${item.city}`;
      const existing = byZone.get(item.zone);
      if (!existing || score > existing.score) {
        byZone.set(item.zone, {
          zone: item.zone,
          label: `${item.city}${item.region && item.region !== "Offset" && item.region !== "Global" ? `, ${item.region}` : ""}`,
          sublabel: item.zone,
          score,
        });
      } else if (existing && score === existing.score && !existing.label.includes(item.city)) {
        // Keep highest-scored representative city per zone
        void key;
      }
    }
  }

  // Also search raw IANA zones (e.g. "America/Argentina/Mendoza" or "Chatham")
  for (const z of availableZones) {
    const zLow = z.toLowerCase();
    const tail = zLow.split("/").pop()?.replace(/_/g, " ") ?? zLow;
    let score = 0;
    if (zLow === q || tail === q) score = 110;
    else if (tail.startsWith(q)) score = 85;
    else if (zLow.includes(q) || tail.includes(q)) score = 50;

    if (score > 0) {
      const existing = byZone.get(z);
      if (!existing || score > existing.score) {
        byZone.set(z, {
          zone: z,
          label: z.split("/").slice(-1)[0].replace(/_/g, " "),
          sublabel: z,
          score,
        });
      }
    }
  }

  return Array.from(byZone.values())
    .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
    .slice(0, limit);
}
