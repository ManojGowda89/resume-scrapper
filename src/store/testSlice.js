import {createSlice} from "@reduxjs/toolkit";



const initialState = {
    name: "Test",
    value: 0,
    items: [1,2,3,4,5],
    add: 0
}

  

const counterSlice = createSlice({
    name: "counter",
    initialState,
    reducers: {
          testing: (state, action) => {
            
            state.items.push(action.payload.newdata)
          },
          testing2: (state, action) => {

            state.value += action.payload.value
          },
          add: (state,action) => {
            state.add = action.payload.value1 + action.payload.value2
          }

    }


})


export const {testing, testing2 ,add}= counterSlice.actions

export default counterSlice.reducer