import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  getGoodsReceipts,
  getGoodsReceiptById,
  receiveGoodsReceipt as receiveGoodsReceiptAPI,
  deleteGoodsReceipt as deleteGoodsReceiptAPI,
} from "./goodsReceiptAPI";


// ================= THUNKS =================


// Fetch all GRNs
export const fetchGoodsReceipts = createAsyncThunk(
  "goodsReceipt/fetchGoodsReceipts",
  async (params, { rejectWithValue }) => {
    try {

      const res = await getGoodsReceipts(params);

      return res.data.data;

    } catch (err) {

      return rejectWithValue(
        err?.response?.data?.message ||
        "Failed to fetch goods receipts"
      );

    }
  }
);


// Fetch single GRN with expected + received items
export const fetchGoodsReceiptById = createAsyncThunk(
  "goodsReceipt/fetchGoodsReceiptById",
  async (id, { rejectWithValue }) => {
    try {

      const res = await getGoodsReceiptById(id);

      return res.data.data;

    } catch (err) {

      return rejectWithValue(
        err?.response?.data?.message ||
        "Failed to fetch goods receipt"
      );

    }
  }
);


// Receive GRN
export const receiveGoodsReceipt = createAsyncThunk(
  "goodsReceipt/receiveGoodsReceipt",
  async ({ id, payload }, { rejectWithValue }) => {

    try {

      const res = await receiveGoodsReceiptAPI(id, payload);

      return res.data.data;

    } catch(err){

      return rejectWithValue(
        err?.response?.data?.message ||
        "Failed to receive goods"
      );

    }

  }
);


// Delete GRN
export const deleteGoodsReceipt = createAsyncThunk(
  "goodsReceipt/deleteGoodsReceipt",
  async (id, { rejectWithValue }) => {

    try {

      await deleteGoodsReceiptAPI(id);

      return id;

    } catch(err){

      return rejectWithValue(
        err?.response?.data?.message ||
        "Failed to delete goods receipt"
      );

    }

  }
);



// ================= SLICE =================


const goodsReceiptSlice = createSlice({

  name:"goodsReceipt",

  initialState:{

    // GRN list
    items:[],

    // Selected GRN detail
    selectedGRN:null,


    loading:false,

    saving:false,

    error:null,

  },


  reducers:{


    clearError:(state)=>{
      state.error=null;
    },


    clearSelectedGRN:(state)=>{
      state.selectedGRN=null;
    }


  },


  extraReducers:(builder)=>{

    builder


    // ================= FETCH ALL GRN =================

    .addCase(fetchGoodsReceipts.pending,(state)=>{

      state.loading=true;
      state.error=null;

    })


    .addCase(fetchGoodsReceipts.fulfilled,(state,action)=>{

      state.loading=false;

      state.items=action.payload;

    })


    .addCase(fetchGoodsReceipts.rejected,(state,action)=>{

      state.loading=false;

      state.error=action.payload;

    })




    // ================= FETCH SINGLE GRN =================


    .addCase(fetchGoodsReceiptById.pending,(state)=>{

      state.loading=true;
      state.error=null;

    })


    .addCase(fetchGoodsReceiptById.fulfilled,(state,action)=>{

      state.loading=false;

      state.selectedGRN=action.payload;

    })


    .addCase(fetchGoodsReceiptById.rejected,(state,action)=>{

      state.loading=false;

      state.error=action.payload;

    })




    // ================= RECEIVE GRN =================


    .addCase(receiveGoodsReceipt.pending,(state)=>{

      state.saving=true;
      state.error=null;

    })


    .addCase(receiveGoodsReceipt.fulfilled,(state,action)=>{

      state.saving=false;


      // update selected GRN after receiving

      state.selectedGRN=action.payload;


      // update list status

      state.items = state.items.map((item)=>{

        if(item.id === action.payload.id){

          return {
            ...item,
            status:action.payload.status
          };

        }

        return item;

      });


    })


    .addCase(receiveGoodsReceipt.rejected,(state,action)=>{

      state.saving=false;

      state.error=action.payload;

    })




    // ================= DELETE GRN =================


    .addCase(deleteGoodsReceipt.pending,(state)=>{

      state.saving=true;
      state.error=null;

    })


    .addCase(deleteGoodsReceipt.fulfilled,(state,action)=>{

      state.saving=false;


      state.items =
        state.items.filter(
          item=>item.id !== action.payload
        );


    })


    .addCase(deleteGoodsReceipt.rejected,(state,action)=>{

      state.saving=false;

      state.error=action.payload;

    });


  }

});



export const {
  clearError,
  clearSelectedGRN

} = goodsReceiptSlice.actions;



export default goodsReceiptSlice.reducer;