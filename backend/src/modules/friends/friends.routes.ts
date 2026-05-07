import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import {
  acceptFriendRequest,
  blockUser,
  getFriendCounts,
  getMessages,
  getUnreadCountsPerFriend,
  listChallenges,
  listFriends,
  listPendingRequests,
  listSentRequests,
  markMessagesRead,
  rejectFriendRequest,
  removeFriend,
  respondToChallenge,
  searchUsers,
  sendChallenge,
  sendFriendRequest,
  sendMessage,
} from './friends.controller.js';

export const friendsRoutes = Router();

friendsRoutes.use(authenticate);

friendsRoutes.get('/', asyncHandler(listFriends));
friendsRoutes.get('/counts', asyncHandler(getFriendCounts));
friendsRoutes.get('/unread-per-friend', asyncHandler(getUnreadCountsPerFriend));
friendsRoutes.get('/requests', asyncHandler(listPendingRequests));
friendsRoutes.get('/sent', asyncHandler(listSentRequests));
friendsRoutes.post('/request', asyncHandler(sendFriendRequest));
friendsRoutes.post('/:id/accept', asyncHandler(acceptFriendRequest));
friendsRoutes.post('/:id/reject', asyncHandler(rejectFriendRequest));
friendsRoutes.delete('/:id', asyncHandler(removeFriend));
friendsRoutes.post('/block', asyncHandler(blockUser));
friendsRoutes.get('/search', asyncHandler(searchUsers));
friendsRoutes.get('/:friendId/messages', asyncHandler(getMessages));
friendsRoutes.post('/:friendId/messages', asyncHandler(sendMessage));
friendsRoutes.post('/:friendId/messages/read', asyncHandler(markMessagesRead));
friendsRoutes.post('/challenge', asyncHandler(sendChallenge));
friendsRoutes.get('/challenges', asyncHandler(listChallenges));
friendsRoutes.post('/challenges/:id/respond', asyncHandler(respondToChallenge));
