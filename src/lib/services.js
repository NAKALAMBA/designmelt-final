// The same options appear in the services section and the booking form.
export const SERVICES = [
  {
    id: 'build',
    title: 'Design and build',
    value: 'Website design and development',
    line: "A website that looks like your business and nobody else's.",
    button: 'Talk about a website',
    points: ['Designed for phones first', 'Words and pages in an order that makes sense', 'Quick to load', 'Search basics and an enquiry form built in']
  },
  {
    id: 'data',
    title: 'Data and analytics',
    value: 'Data and analytics',
    line: 'Find out who visits, where they come from and what makes them get in touch.',
    button: 'Talk about analytics',
    points: ['Tracking for clicks, forms and bookings', 'A clear view of where enquiries come from', 'One dashboard you can read without a manual', 'Monthly notes on what to change next']
  },
  {
    id: 'both',
    title: 'The full melt',
    value: 'Website + analytics',
    recommended: true,
    line: 'A website and its analytics, planned together from day one.',
    button: 'Talk about both',
    points: ['Everything in design and build', 'Everything in data and analytics', 'Tracking planned with the first page']
  }
];

// Each mood recolours the booking card. `field` is the background inside its text boxes.
export const MOODS = [
  { name: 'Warm', bg: '#f2c572', ink: '#1d140f', accent: '#1d140f', onAccent: '#f6efe2', field: '#fffaf2', error: '#8a1f12' },
  { name: 'Bold', bg: '#1d140f', ink: '#f6efe2', accent: '#ef6a3a', onAccent: '#1d140f', field: '#33261e', error: '#ffb3a1', ring: '#ef6a3a' },
  { name: 'Calm', bg: '#cfe3dc', ink: '#1d140f', accent: '#136b67', onAccent: '#ffffff', field: '#fffaf2', error: '#8a1f12' },
  { name: 'Luxe', bg: '#0b0908', ink: '#f7efe3', accent: '#ffb95e', onAccent: '#0b0908', field: '#231d18', error: '#ffb3a1', ring: '#ffb95e' },
  { name: 'Playful', bg: '#f7b8c4', ink: '#1d140f', accent: '#1d140f', onAccent: '#f6efe2', field: '#fffaf2', error: '#8a1f12' }
];
