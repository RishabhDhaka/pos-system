import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('sessionId');

  if (!sessionId) {
    return new Response('Missing sessionId', { status: 400 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      let active = true;

      // Listen for connection close
      req.signal.addEventListener('abort', () => {
        active = false;
        controller.close();
      });

      const encoder = new TextEncoder();
      
      // Simple polling loop inside the stream
      while (active) {
        try {
          const scans = await prisma.remoteScan.findMany({
            where: { sessionId, processed: false },
            orderBy: { createdAt: 'asc' }
          });

          if (scans.length > 0) {
            for (const scan of scans) {
              if (!active) break;
              
              // Push the event to the client
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(scan)}\n\n`));
              
              // Mark as processed immediately
              await prisma.remoteScan.update({
                where: { id: scan.id },
                data: { processed: true }
              });
            }
          }
        } catch (error) {
          console.error('SSE Stream error:', error);
        }

        // Wait 1 second before checking again
        if (active) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}
