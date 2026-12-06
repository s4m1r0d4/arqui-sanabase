export const baseSchemaOptions = {
  versionKey: false,
  toJSON: {
    transform: (_document, returnedObject) => {
      returnedObject.id = String(returnedObject._id);
      delete returnedObject._id;
      return returnedObject;
    },
  },
  toObject: {
    transform: (_document, returnedObject) => {
      returnedObject.id = String(returnedObject._id);
      delete returnedObject._id;
      return returnedObject;
    },
  },
};
