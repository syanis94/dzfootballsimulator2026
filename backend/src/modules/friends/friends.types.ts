export type FriendshipStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'BLOCKED';
export type FriendlyChallengeStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';

export type FriendProfile = {
  userId: string;
  managerName: string;
  friendCode: string;
  clubName: string | null;
  clubDivision: string | null;
  lastActiveAt: string | null;
  isOnline: boolean;
};

export type FriendRequest = {
  id: string;
  requester: {
    userId: string;
    managerName: string;
    friendCode: string;
    clubName: string | null;
  };
  createdAt: string;
};

export type SentRequest = {
  id: string;
  receiver: {
    userId: string;
    managerName: string;
    friendCode: string;
    clubName: string | null;
  };
  createdAt: string;
};

export type FriendCounts = {
  friendCount: number;
  pendingRequestCount: number;
  unreadMessageCount: number;
};

export type Message = {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  readAt: string | null;
  createdAt: string;
};

export type PaginatedMessages = {
  messages: Message[];
  nextCursor: string | null;
};

export type Challenge = {
  id: string;
  challengerClubId: string;
  challengerClubName: string;
  challengedClubId: string;
  challengedClubName: string;
  status: FriendlyChallengeStatus;
  expiresAt: string;
  createdAt: string;
};

export type SearchResult = {
  userId: string;
  managerName: string;
  friendCode: string;
  clubName: string | null;
};
