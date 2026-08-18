import { auth, currentUser } from "@clerk/nextjs/server";
import { Liveblocks } from "@liveblocks/node";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

const liveblocks = new Liveblocks({
	secret: process.env.LIVEBLOCKS_SECRET_KEY!,
});

export const POST = async (request: Request) => {
	const authorization = await auth();
	const user = await currentUser();

	if (!authorization || !user) {
		console.log("🔴 AUTH FAILED: No user or authorization found in Clerk.");
		return new Response("Unauthorized", { status: 403 });
	}

	const { room } = await request.json();
	const board = await convex.query(api.board.get, { boardId: room });

	if (board?.orgId !== authorization.orgId) {
		console.log("🔴 ORG MISMATCH: Board orgId is", board?.orgId, "but User orgId is", authorization.orgId);
		return new Response("Unauthorized", { status: 403 });
	}

	const userInfo = {
		name: user.firstName || "Anonymous",
		picture: user.imageUrl!,
	};

	const session = liveblocks.prepareSession(user.id, { userInfo });

	if (room) {
		session.allow(room, session.FULL_ACCESS);
	}

	const { status, body } = await session.authorize();
	return new Response(body, { status });
};
