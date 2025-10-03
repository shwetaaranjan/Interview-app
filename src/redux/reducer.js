import { v4 as uuidv4 } from "uuid";

const initialState = {
  candidates: [],
};

export default function rootReducer(state = initialState, action) {
  switch (action.type) {
    case "ADD_CANDIDATE":
      return { ...state, candidates: [...state.candidates, action.payload] };
    case "UPDATE_CANDIDATE":
      return {
        ...state,
        candidates: state.candidates.map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case "SET_CANDIDATES":
      return { ...state, candidates: action.payload };
    default:
      return state;
  }
}
