"use server";

import { redirect } from "next/navigation";
import { createBooking } from "@/lib/bookings";
import { isSlotBookable } from "@/lib/clinic";

export type BookState = {
  error?: string;
  slotTaken?: boolean;
  name?: string;
  phone?: string;
  attempt: number;
};

export async function bookSlot(prev: BookState, formData: FormData): Promise<BookState> {
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  const phone = String(formData.get("phone") ?? "").replace(/[\s\-().]/g, "");
  const attempt = prev.attempt + 1;
  const keep = { name, phone, attempt };

  if (name.length < 1 || name.length > 100) {
    return { ...keep, error: "Please enter your name." };
  }
  if (!/^\+?[0-9]{10,15}$/.test(phone)) {
    return { ...keep, error: "Please enter a valid phone number (10 digits, or with country code)." };
  }
  if (!isSlotBookable(date, time, new Date())) {
    return { ...keep, slotTaken: true, error: "This time is no longer available. Please pick another." };
  }

  const result = await createBooking({ date, time, name, phone });

  if (!result.ok) {
    if (result.reason === "slot_taken") {
      return { ...keep, slotTaken: true, error: "Sorry, someone just booked this slot. Please pick another time." };
    }
    if (result.reason === "invalid") {
      return { ...keep, error: "Some details look wrong. Please check and try again." };
    }
    return { ...keep, error: "Something went wrong. Please try again." };
  }

  redirect(`/booking/${result.id}`);
}
