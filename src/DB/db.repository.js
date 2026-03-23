import { User } from "./models/user.model.js";

//findOne
export const findOne = async ({
  model,
  filter = {},
  select = "",
  options = {},
} = {}) => {
  const doc = model.findOne(filter).select(select);
  if (options.lean) {
    doc.lean();
  }
  return await doc.exec();
};

//find
export const find = async ({ model, options = {}, select = "" } = {}) => {
  const doc = model.find({}).select(select);
  if (options.lean) {
    doc.lean();
  }
  return await doc.exec();
};

//create
export const create = async ({
  model,
  data = [{}],
  options = { validateBeforeSave: true },
} = {}) => {
  return await model.create(data);
};

//findById
export const findById = async ({
  model,
  id,
  select = "",
  options = {},
} = {}) => {
  const doc = model.findById(id).select(select);
  if (options.lean) {
    doc.lean();
  }
  return await doc.exec();
};

//delete
export const deleteOne = async ({ model, filter = {}, options = {} } = {}) => {
  return await model.deleteOne(filter);
};

//deleteMany
export const deleteMany = async ({ model, filter = {}, options = {} } = {}) => {
  return await model.deleteMany(filter);
};

//updateOne
export const updateOne = async ({
  model,
  filter = {},
  update = {},
  options = {},
}) => {
  return await model.updateOne(filter, update);
};

//findOneAndUpdate
export const findOneAndUpdate = async ({
  model,
  filter = {},
  update = {},
  options = {},
}) => {
  return await model.findOneAndUpdate(filter, update);
};
