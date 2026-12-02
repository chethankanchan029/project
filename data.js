const campusLocations = [
  {
    id: 1,
    name: "Main Gate",
    description: "The main visitor entrance to the BMSIT campus.",
    building: "Campus Entrance",
    floor: "Campus level",
    directions: "Enter through the main gate and check in with campus security for visitor assistance.",
    category: "Facilities",
    routeNode: "Main Gate",
    graphNodeId: "w_end",
    mapMarker: true,
    mapLabel: "Main Gate",
    x: 15,
    y: 50
  },
  {
    id: 2,
    name: "Administration Block",
    description: "Administrative services and general campus enquiries.",
    building: "Administration Block",
    floor: "Confirm on site",
    directions: "From the Main Gate, follow the campus signs to the Administration Block; confirm the current route with security.",
    category: "Offices",
    routeNode: "Admin Block",
    graphNodeId: "admin",
    mapMarker: true,
    mapLabel: "Admin Block",
    x: 31,
    y: 28
  },
  {
    id: 3,
    name: "CSE Department",
    description: "Department of Computer Science and Engineering.",
    building: "Academic Block (confirm on site)",
    floor: "Confirm on site",
    directions: "From the Main Gate, follow signs for CSE or the academic departments and ask campus staff to confirm the building and floor.",
    category: "Departments",
    routeNode: "CSE Block",
    graphNodeId: null,
    mapMarker: true,
    x: 49,
    y: 27
  },
  {
    id: 4,
    name: "ISE Department",
    description: "Department of Information Science and Engineering.",
    building: "Academic Block (confirm on site)",
    floor: "Confirm on site",
    directions: "From the Main Gate, follow signs for ISE or the academic departments and ask campus staff to confirm the building and floor.",
    category: "Departments",
    routeNode: "ISE Department",
    graphNodeId: null,
    x: 69,
    y: 28
  },
  {
    id: 5,
    name: "AIML Department",
    description: "Department of Artificial Intelligence and Machine Learning.",
    building: "Academic Block (confirm on site)",
    floor: "Confirm on site",
    directions: "From the Main Gate, follow signs for AIML or the academic departments and ask campus staff to confirm the building and floor.",
    category: "Departments",
    routeNode: "AIML Department",
    graphNodeId: null,
    x: 86,
    y: 31
  },
  {
    id: 6,
    name: "Library",
    description: "Campus library for study, reading, and learning resources.",
    building: "Library (confirm on site)",
    floor: "Confirm on site",
    directions: "From the Main Gate, follow campus signs for the Library; confirm its current entrance and floor with staff.",
    category: "Facilities",
    routeNode: "Library",
    graphNodeId: "library",
    mapMarker: true,
    x: 22,
    y: 70
  },
  {
    id: 7,
    name: "Auditorium",
    description: "Campus venue for events, talks, and gatherings.",
    building: "Auditorium (confirm on site)",
    floor: "Confirm on site",
    directions: "From the Main Gate, follow event or auditorium signs; check with security if an event entrance is in use.",
    category: "Facilities",
    routeNode: "Auditorium",
    graphNodeId: "auditorium",
    mapMarker: true,
    x: 42,
    y: 71
  },
  {
    id: 8,
    name: "Cafeteria",
    description: "On-campus dining and refreshment area.",
    building: "Cafeteria (confirm on site)",
    floor: "Confirm on site",
    directions: "From the Main Gate, follow campus signs for the Cafeteria or ask a staff member for the nearest dining area.",
    category: "Facilities",
    routeNode: "Cafeteria",
    graphNodeId: null,
    mapMarker: true,
    x: 61,
    y: 69
  },
  {
    id: 9,
    name: "Hostel",
    description: "Student accommodation area; visitor access may be restricted.",
    building: "Hostel (confirm on site)",
    floor: "Confirm on site",
    directions: "Ask campus security for the designated hostel route and visitor access requirements before proceeding.",
    category: "Facilities",
    routeNode: "Hostel",
    graphNodeId: null,
    x: 80,
    y: 70
  },
  {
    id: 10,
    name: "Examination Section",
    description: "Office for examination-related enquiries and support.",
    building: "Administration Block (confirm on site)",
    floor: "Confirm on site",
    directions: "From the Main Gate, follow signs to the Administration Block and ask staff for the Examination Section.",
    category: "Offices",
    routeNode: "Examination Section",
    graphNodeId: null,
    x: 95,
    y: 52
  }
];

const emergencyContacts = [
  {
    id: "security",
    name: "Security Office",
    phone: "",
    location: "Ask at the Main Gate security desk for the current office location."
  },
  {
    id: "medical",
    name: "Medical Room",
    phone: "",
    location: "Ask the Security Office or Administration for the current medical room location."
  },
  {
    id: "administration",
    name: "Administration Contact",
    phone: "",
    location: "Administration Block; confirm the correct office and floor at reception."
  },
  {
    id: "anti-ragging",
    name: "Anti-Ragging Cell",
    phone: "",
    location: "Ask Administration or Student Affairs for the current Anti-Ragging Cell location."
  }
];
