'use client';

import React, { useState } from 'react';
import { useCRM } from '@/context/CRMContext';
import { Lead } from '@/types/crm';
import { formatDate, formatCurrency, exportToCSV } from '@/lib/storage';
import {
  UserCheck,
  Plus,
  Search,
  Download,
  Calendar,
  Phone,
  CheckCircle2,
  ArrowRight,
  X,
  Pencil,
  Trash2
} from 'lucide-react';

type LeadFormValues = Omit<Lead, 'id' | 'createdAt'>;

const createEmptyLeadForm = (): LeadFormValues => ({
  leadCode: '',
  name: '',
  phone: '',
  email: '',
  interestedModel: 'Ather 450X',
  source: 'Walk-in',
  status: 'New',
  assignedStaff: 'Sneha Dixit',
  testRideDate: '',
  followUpDate: new Date().toISOString().slice(0, 10),
  budget: 145000,
  notes: ''
});

export default function LeadsView() {
  const { leads, createLead, updateLead, updateLeadStatus, deleteLead, convertLeadToCustomer, setActiveTab } = useCRM();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [leadForm, setLeadForm] = useState<LeadFormValues>(createEmptyLeadForm);
  const [actionError, setActionError] = useState('');

  const filteredLeads = leads.filter(l => {
    const matchesSearch =
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.phone.includes(searchTerm) ||
      l.interestedModel.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.leadCode.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = selectedStatus === 'All' ? true : l.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const activePage = Math.min(currentPage, pageCount);
  const paginatedLeads = filteredLeads.slice((activePage - 1) * pageSize, activePage * pageSize);
  const firstLeadNumber = filteredLeads.length ? (activePage - 1) * pageSize + 1 : 0;
  const lastLeadNumber = Math.min(activePage * pageSize, filteredLeads.length);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.name.trim() || !leadForm.phone.trim()) return;

    createLead(leadForm);
    setIsAddLeadOpen(false);
    setLeadForm(createEmptyLeadForm());
  };

  const openEditLead = (lead: Lead) => {
    setActionError('');
    setEditingLead(lead);
    setLeadForm({
      leadCode: lead.leadCode,
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      interestedModel: lead.interestedModel,
      source: lead.source,
      status: lead.status,
      assignedStaff: lead.assignedStaff,
      testRideDate: lead.testRideDate || '',
      followUpDate: lead.followUpDate || '',
      budget: lead.budget ?? 0,
      notes: lead.notes
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead || !leadForm.name.trim() || !leadForm.phone.trim()) return;

    updateLead(editingLead.id, leadForm);
    setEditingLead(null);
    setLeadForm(createEmptyLeadForm());
  };

  const closeLeadForm = () => {
    setIsAddLeadOpen(false);
    setEditingLead(null);
    setLeadForm(createEmptyLeadForm());
  };

  const handleDelete = async (lead: Lead) => {
    if (!window.confirm(`Delete the lead for ${lead.name}? This cannot be undone.`)) return;
    setActionError('');
    try {
      const result = await deleteLead(lead.id);
      if (!result.success) setActionError(result.message);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not delete lead.');
    }
  };

  const handleConvert = (leadId: string) => {
    const cust = convertLeadToCustomer(leadId);
    if (cust) {
      alert(`Lead converted to Customer Profile: ${cust.name} (${cust.customerCode})!`);
      setActiveTab('customers');
    }
  };

  const statusBadge = (st: Lead['status']) => {
    switch (st) {
      case 'New':
        return 'bg-blue-100 text-blue-800';
      case 'Test Ride Booked':
        return 'bg-amber-100 text-amber-800';
      case 'Follow-up':
        return 'bg-purple-100 text-purple-800';
      case 'Converted':
        return 'bg-emerald-100 text-emerald-800';
      case 'Lost':
        return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-blue-600" />
            Leads & Test Ride Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track walk-in enquiries, test ride schedules, salesperson follow-ups, and convert leads to booked customers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportToCSV(leads, 'Leads_Enquiries_Report')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={() => {
              setActionError('');
              setEditingLead(null);
              setLeadForm(createEmptyLeadForm());
              setIsAddLeadOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add New Lead
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search lead name, phone, model..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-blue-500 transition"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
          >
            <option value="All">All Pipeline Stages</option>
            <option value="New">New Enquiries</option>
            <option value="Test Ride Booked">Test Ride Booked</option>
            <option value="Follow-up">Under Follow-up</option>
            <option value="Converted">Converted to Sales</option>
            <option value="Lost">Lost / Dropped</option>
          </select>
        </div>
      </div>

      {actionError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {actionError}
        </p>
      )}

      {/* Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <th className="p-3.5">Lead Details</th>
                <th className="p-3.5">Interested Model</th>
                <th className="p-3.5">Source & Staff</th>
                <th className="p-3.5">Test Ride / Follow-up</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5">Notes</th>
                <th className="p-3.5 text-center">Conversion</th>
                <th className="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/70 transition">
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{lead.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{lead.phone}</div>
                    <div className="text-[10px] text-slate-400">{lead.leadCode}</div>
                  </td>
                  <td className="p-3.5">
                    <span className="font-semibold text-slate-800">{lead.interestedModel}</span>
                    {lead.budget && (
                      <span className="block text-[10px] text-emerald-700 font-mono">Budget: {formatCurrency(lead.budget)}</span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <div className="text-slate-700 font-medium">{lead.source}</div>
                    <div className="text-[10px] text-slate-400">{lead.assignedStaff}</div>
                  </td>
                  <td className="p-3.5 space-y-0.5">
                    {lead.testRideDate && (
                      <div className="text-[11px] font-semibold text-amber-800 flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>Ride: {lead.testRideDate.replace('T', ' ')}</span>
                      </div>
                    )}
                    {lead.followUpDate && (
                      <div className="text-[10px] text-slate-500">
                        Follow-up: {formatDate(lead.followUpDate)}
                      </div>
                    )}
                  </td>
                  <td className="p-3.5 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusBadge(lead.status)}`}>
                      {lead.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-600 max-w-xs truncate text-[11px]">
                    {lead.notes || 'No notes added'}
                  </td>
                  <td className="p-3.5 text-center">
                    {lead.status !== 'Converted' ? (
                      <button
                        onClick={() => handleConvert(lead.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Convert</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-700 font-bold">Converted ✓</span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditLead(lead)}
                        aria-label={`Edit ${lead.name}`}
                        className="rounded-lg p-2 text-blue-700 hover:bg-blue-50"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(lead)}
                        aria-label={`Delete ${lead.name}`}
                        className="rounded-lg p-2 text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p className="text-slate-500">
            Showing {firstLeadNumber}-{lastLeadNumber} of {filteredLeads.length} leads
          </p>
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => setCurrentPage(activePage - 1)}
              disabled={activePage === 1}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="min-w-16 text-center text-slate-600">
              Page {activePage} of {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage(activePage + 1)}
              disabled={activePage === pageCount}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {(isAddLeadOpen || editingLead) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lead-form-title"
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 id="lead-form-title" className="text-sm font-bold text-slate-900">
                {editingLead ? 'Edit Lead Details' : 'Register Walk-in / Digital Lead'}
              </h3>
              <button
                type="button"
                onClick={closeLeadForm}
                aria-label="Close lead form"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={editingLead ? handleEditSubmit : handleAddSubmit} className="mt-4 space-y-3 text-xs">
              {editingLead && (
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Lead Code</label>
                  <input
                    type="text"
                    required
                    value={leadForm.leadCode}
                    onChange={event => setLeadForm({ ...leadForm, leadCode: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Customer / Lead Name *</label>
                <input
                  type="text"
                  required
                  value={leadForm.name}
                  onChange={event => setLeadForm({ ...leadForm, name: event.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  placeholder="e.g. Ananya Roy"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={leadForm.phone}
                    onChange={event => setLeadForm({ ...leadForm, phone: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                    placeholder="+91 98XXX XXXXX"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    value={leadForm.email}
                    onChange={event => setLeadForm({ ...leadForm, email: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Interested Model</label>
                  <input
                    type="text"
                    value={leadForm.interestedModel}
                    onChange={event => setLeadForm({ ...leadForm, interestedModel: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                    placeholder="e.g. TVS iQube ST, Ather Rizta"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Lead Source</label>
                  <select
                    value={leadForm.source}
                    onChange={event => setLeadForm({ ...leadForm, source: event.target.value as Lead['source'] })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  >
                    <option value="Walk-in">Walk-in Showroom</option>
                    <option value="Phone Enquiry">Phone Enquiry</option>
                    <option value="Website Lead">Website Lead</option>
                    <option value="Social Media">Social Media / Meta Ads</option>
                    <option value="Referral">Existing Customer Referral</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Assigned Staff</label>
                  <input
                    type="text"
                    value={leadForm.assignedStaff}
                    onChange={event => setLeadForm({ ...leadForm, assignedStaff: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Status</label>
                  <select
                    value={leadForm.status}
                    onChange={event => setLeadForm({ ...leadForm, status: event.target.value as Lead['status'] })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  >
                    <option value="New">New</option>
                    <option value="Test Ride Booked">Test Ride Booked</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Converted">Converted</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Test Ride Slot</label>
                  <input
                    type="datetime-local"
                    value={leadForm.testRideDate || ''}
                    onChange={event => setLeadForm({ ...leadForm, testRideDate: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Follow-up Date</label>
                  <input
                    type="date"
                    value={leadForm.followUpDate || ''}
                    onChange={event => setLeadForm({ ...leadForm, followUpDate: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Estimated Budget (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={leadForm.budget ?? ''}
                  onChange={event => setLeadForm({ ...leadForm, budget: Number(event.target.value) })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Customer Discussion Notes</label>
                <textarea
                  rows={3}
                  value={leadForm.notes}
                  onChange={event => setLeadForm({ ...leadForm, notes: event.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  placeholder="e.g. Wants a test ride; comparing battery range."
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={closeLeadForm}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
                >
                  {editingLead ? 'Update Lead' : 'Save Lead Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
