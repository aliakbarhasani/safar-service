/**
 * driver.route.js - ������� ����� ����ϐ�� (����� 07)
 * 
 * ���� ������ ���� ������ authenticate ������ ������
 */

const express = require('express');
const router = express.Router();
const {
  registerDriver,
  updateDriverAccountStatus,
  updateOperationalStatus,
  updateLocation,
  getDriverById,
  getAllDrivers
} = require('../controllers/driver.controller');
const { authenticate, authorize } = require('../../10-auth-management/presentation/middleware/auth.middleware');

// ��ʝ��� ������ ����
router.post('/', authenticate, registerDriver);

// ����� ����� ���� ���� ����� (���� �� ���� drivers.manage)
router.patch('/:id/account-status', authenticate, authorize('drivers.manage'), updateDriverAccountStatus);

// ����� ����� ������� (������/������)
router.patch('/:id/operational-status', authenticate, updateOperationalStatus);

// ���������� ������ ����
router.patch('/:id/location', authenticate, updateLocation);

// ������ ������� ������
router.get('/:id', authenticate, getDriverById);

// ������ ���� ����ϐ��
router.get('/', authenticate, getAllDrivers);

module.exports = router;
