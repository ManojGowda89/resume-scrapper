import { configureStore } from "@reduxjs/toolkit";
import testReducer from "./testSlice.js";

const store = configureStore({
    reducer: {
        test: testReducer
    },
    devTools: true
})

export { store }