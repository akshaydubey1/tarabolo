import { Redirect } from 'expo-router';

// Any unknown path (including hosts that serve the web build at /index.html) lands on Today.
export default function NotFound() {
  return <Redirect href="/" />;
}
