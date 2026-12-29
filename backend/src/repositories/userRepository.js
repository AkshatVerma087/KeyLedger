import { User } from "../models/userModel.js";

export const createUser = (data) => User.create(data);

export const findUserById = (id) => User.findById(id);

export const deleteUserById = (id) => User.findByIdAndDelete(id);

// The model hides password by default, so login has to ask for it.
export const findUserWithPassword = (username) => User.findOne({ username }).select("+password");