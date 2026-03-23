import { NotFoundException } from "../../common/utils/response/error.response.js";
import {
  create,
  deleteOne,
  find,
  findById,
  findOne,
} from "../../DB/db.repository.js";
import { Message } from "../../DB/models/message.model.js";
import { User } from "../../DB/models/user.model.js";

//send message
export const sendMessage = async (inputs) => {
  const { user, receiverId, content, files } = inputs;
  const receiver = await findOne({
    model: User,
    filter: { _id: receiverId, confirmEmail: { $exists: true } },
  });
  if (!receiver) {
    return NotFoundException("receiver user not found");
  }
  const message = await create({
    model: Message,
    data: {
      senderId: user?._id,
      receiverId,
      content,
      attachments: files?.map((file) => file.finalPath) || [],
    },
  });

  return message;
};

//get message by id
export const getMessage = async (inputs) => {
  const { messageId, user } = inputs;
  const message = await findOne({
    model: Message,
    filter: {
      _id: messageId,
      $or: [{ senderId: user._id }, { receiverId: user._id }],
    },
    select: "-senderId",
  });

  if (!message) throw NotFoundException("No messages found");

  return message;
};

//get all messages
export const getAllMessages = async () => {
  const messages = await find({
    model: Message,
    select: "-senderId",
  });
  if (messages?.length === 0) {
    return NotFoundException("no messages yet");
  }

  return messages;
};

//delete message by id
export const deleteMessage = async (inputs) => {
  const { messageId, user } = inputs;
  const deleteResult = await deleteOne({
    model: Message,
    filter: { _id: messageId, receiverId: user._id },
  });
  if (deleteResult.deletedCount === 0) {
    return NotFoundException("message not found or you are not authorized");
  }

  return deleteResult;
};


//TODO : use aggregate (it is better) : 
export const getMessage = async ({ user, messageId }) => {
//   const redisKey = cacheKey({ id: messageId, service: "getMessage" });
//   const redisValue = await get({ key: redisKey });
//   if (redisValue) return redisValue;
//   const messages = await aggregate({
//     model: Message,
//     pipeline: [
//       {
//         $match: {
//           _id: new Types.ObjectId(messageId),
//           receiverId: new Types.ObjectId(user._id),
//         },
//       },
//       {
//         $lookup: {
//           from: "users",
//           let: { senderId: "$senderId", type: "$type" },
//           pipeline: [
//             {
//               $match: {
//                 $expr: {
//                   $and: [
//                     { $eq: ["$_id", "$$senderId"] },
//                     { $ne: ["$$type", MessageTypeEnum.Anonymous] },
//                   ],
//                 },
//               },
//             },
//             {
//               $project: {
//                 firstName: 1,
//                 lastName: 1,
//                 profilePicture: 1,
//               },
//             },
//           ],
//           as: "sender",
//         },
//       },
//       {
//         $unwind: { path: "$sender", preserveNullAndEmptyArrays: true },
//       },
//       {
//         $addFields: {
//           senderId: "$$REMOVE",
//         },
//       },
//       {
//         $project: {
//           sender: 1,
//           type: 1,
//           content: 1,
//           receiverId: 1,
//           attachments: 1,
//           isRead: 1,
//           __v: 1,
//           createdAt: 1,
//           updatedAt: 1,
//         },
//       },
//     ],
//   });
//   const message = messages[0];
//   if (!message) {
//     return NotFoundException({ message: "message not found" });
//   }
//   await set({
//     key: redisKey,
//     value: message,
//     time: 5 * 60,
//   });

//   return message;
// };

