import { Suspense } from 'react';
import { RoomContainer } from '@/components/room/RoomContainer';

async function RoomRouteContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RoomContainer roomId={id} />;
}

/**
 * Dynamic route for `/room/[id]` rendering the game room screen.
 */
export default function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <RoomRouteContent params={params} />
    </Suspense>
  );
}
