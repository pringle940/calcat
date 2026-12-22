import { Redirect } from 'expo-router';

// The live map becomes the home screen in Milestone 2.
export default function Index() {
  return <Redirect href="/timetable" />;
}
