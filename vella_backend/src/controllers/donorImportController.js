const { successResponse, errorResponse } = require("../helpers/response");
const { importDonors, undoDonorImport, listDonorImports } = require("../services/donorImportService");
const { importDonations } = require("../services/donationImportService");

const importDonorsController = async (req, res) => {
    try {
        const result = await importDonors(req.user.uid, req.body);
        return successResponse(res, 200, "Donor import processed.", result);
    } catch (error) {
        return errorResponse(res, error.status || 400, error.message);
    }
};

const undoDonorImportController = async (req, res) => {
    try {
        const result = await undoDonorImport(req.user.uid, req.body?.batchId);
        return successResponse(res, 200, "Donor import undone.", result);
    } catch (error) {
        return errorResponse(res, error.status || 400, error.message);
    }
};

const listDonorImportsController = async (req, res) => {
    try {
        return successResponse(res, 200, "Donor imports retrieved.", await listDonorImports());
    } catch (error) {
        return errorResponse(res, error.status || 400, error.message);
    }
};

const importDonationsController = async (req, res) => {
    try {
        const result = await importDonations(req.user.uid, req.body);
        return successResponse(res, 200, "Donation import processed.", result);
    } catch (error) {
        return errorResponse(res, error.status || 400, error.message);
    }
};

module.exports = {
    importDonorsController,
    importDonationsController,
    undoDonorImportController,
    listDonorImportsController,
};
