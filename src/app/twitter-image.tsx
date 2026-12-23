import OpenGraphImage from './opengraph-image';

export const runtime = 'nodejs';
export const alt =
  'GitGraph — Turn any GitHub repo, local folder, or branch diff into an interactive architecture diagram';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function TwitterImage() {
  return OpenGraphImage();
}
