export interface SampleRequest {
  id: string;
  label: string;
  text: string;
}

export const MAIN_DEMO_REQUEST = 'Build a modern website quickly.';

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'demo-short',
    label: 'Main demo',
    text: MAIN_DEMO_REQUEST,
  },
  {
    id: 'cafe-booking',
    label: 'Bakery website',
    text: 'Create a simple website for our bakery with online ordering, booking form, and a clean gallery by Friday. Budget is $1,500. I will provide photos and menu text.',
  },
  {
    id: 'fitness-app',
    label: 'Fitness mobile app',
    text: 'We need a user-friendly mobile app for iOS and Android with user login, workout tracking, and Stripe payment. Must work offline without ads. Launch ASAP.',
  },
];
